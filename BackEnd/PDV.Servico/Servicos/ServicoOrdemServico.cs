using Microsoft.EntityFrameworkCore;
using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Dominio.Repositorios;
using PDV.Infraestrutura.Contexto;
using PDV.Servico.Dtos;
using PDV.Servico.Interfaces;
using PDV.Servico.Mapeamentos;

namespace PDV.Servico.Servicos;

public class ServicoOrdemServico : IServicoOrdemServico
{
    private readonly IRepositorioOrdemServico _repositorio;
    private readonly IRepositorioCliente _repositorioCliente;
    private readonly IRepositorioServico _repositorioServico;
    private readonly PdvDbContext _contexto;
    private readonly IServicoWhatsApp? _servicoWhatsApp;

    public ServicoOrdemServico(
        IRepositorioOrdemServico repositorio,
        IRepositorioCliente repositorioCliente,
        IRepositorioServico repositorioServico,
        PdvDbContext contexto,
        IServicoWhatsApp? servicoWhatsApp = null)
    {
        _repositorio = repositorio;
        _repositorioCliente = repositorioCliente;
        _repositorioServico = repositorioServico;
        _contexto = contexto;
        _servicoWhatsApp = servicoWhatsApp;
    }

    public async Task<IReadOnlyList<OrdemServicoDto>> ListarAsync(
        string? busca = null,
        string? status = null,
        string? clienteId = null,
        bool emAndamento = false,
        CancellationToken cancelamento = default)
    {
        var ordens = await _repositorio.ObterTodasAsync(busca, status, clienteId, emAndamento, cancelamento);
        return ordens.Select(ordem => ordem.ParaDto()).ToList();
    }

    public async Task<IReadOnlyList<OrdemServicoDto>> ListarPorClienteAsync(
        string clienteId,
        CancellationToken cancelamento = default)
    {
        var ordens = await _repositorio.ObterPorClienteAsync(clienteId, cancelamento);
        return ordens.Select(ordem => ordem.ParaDto()).ToList();
    }

    public async Task<OrdemServicoDto?> ObterAsync(string id, CancellationToken cancelamento = default)
    {
        var ordem = await _repositorio.ObterPorIdAsync(id, cancelamento);
        return ordem?.ParaDto();
    }

    public async Task<OrdemServicoDto> CriarAsync(OrdemServicoEntradaDto entrada, CancellationToken cancelamento = default)
    {
        Validar(entrada);

        await using var transacao = _contexto.Database.IsRelational()
            ? await _contexto.Database.BeginTransactionAsync(cancelamento)
            : null;

        try
        {
            var cliente = await ResolverClienteAsync(entrada, cancelamento);
            var status = StatusOrdemServico.Normalizar(entrada.Status);
            var numero = await _repositorio.GerarProximoNumeroAsync(cancelamento);
            var ordemId = Guid.NewGuid().ToString();
            var itensServico = await MontarItensAsync(entrada.ItensServico, cancelamento);
            var itensPeca = await MontarEReconciliarPecasAsync(
                entrada.ItensPeca,
                pecasAnteriores: [],
                manterBaixa: StatusOrdemServico.ExigeBaixaEstoque(status),
                reutilizarAnterioresQuandoNulo: false,
                ordemId,
                numero,
                cancelamento);

            var valor = CalcularValor(entrada.Valor ?? 0m, itensServico, itensPeca);
            var hoje = DateOnly.FromDateTime(DateTime.Today);
            var marca = (entrada.Marca ?? string.Empty).Trim();
            var modelo = (entrada.Modelo ?? string.Empty).Trim();
            var tipo = string.IsNullOrWhiteSpace(entrada.TipoAparelho) ? TiposAparelho.Outro : entrada.TipoAparelho.Trim();
            var aparelho = string.IsNullOrWhiteSpace(entrada.Aparelho)
                ? $"{marca} {modelo}".Trim()
                : entrada.Aparelho.Trim();

            var formaPagamento = string.IsNullOrWhiteSpace(entrada.FormaPagamento)
                ? null
                : entrada.FormaPagamento.Trim();

            var ordem = new OrdemServico
            {
                Id = ordemId,
                Numero = numero,
                ClienteId = cliente.Id,
                Cliente = cliente.Nome,
                ContatoCliente = cliente.Telefone,
                TipoAparelho = tipo,
                Marca = marca,
                Modelo = modelo,
                Aparelho = string.IsNullOrWhiteSpace(aparelho) ? tipo : aparelho,
                EstadoAparelho = string.IsNullOrWhiteSpace(entrada.EstadoAparelho)
                    ? EstadosAparelho.Bom
                    : entrada.EstadoAparelho.Trim(),
                Problema = entrada.Problema!.Trim(),
                Status = status,
                Prioridade = entrada.Prioridade ?? PrioridadesOrdemServico.Media,
                Valor = valor,
                ItensServico = itensServico,
                ItensPeca = itensPeca,
                FormaPagamento = formaPagamento,
                TecnicoUsuarioId = string.IsNullOrWhiteSpace(entrada.TecnicoUsuarioId)
                    ? null
                    : entrada.TecnicoUsuarioId.Trim(),
                Data = hoje,
                Prazo = entrada.Prazo ?? hoje.AddDays(7),
                DataSaida = StatusOrdemServico.EstaEncerrada(status)
                    ? entrada.DataSaida ?? hoje
                    : entrada.DataSaida,
            };

            if (status == StatusOrdemServico.Entregue && valor > 0m)
            {
                await RegistrarRecebimentoCaixaAsync(ordem, cancelamento);
            }

            _contexto.OrdensServico.Add(ordem);
            await _contexto.SaveChangesAsync(cancelamento);

            if (transacao is not null)
            {
                await transacao.CommitAsync(cancelamento);
            }

            return ordem.ParaDto();
        }
        catch
        {
            if (transacao is not null)
            {
                await transacao.RollbackAsync(cancelamento);
            }

            throw;
        }
    }

    public async Task<OrdemServicoDto?> AtualizarAsync(
        string id,
        OrdemServicoEntradaDto entrada,
        CancellationToken cancelamento = default)
    {
        Validar(entrada, atualizacao: true);

        await using var transacao = _contexto.Database.IsRelational()
            ? await _contexto.Database.BeginTransactionAsync(cancelamento)
            : null;

        try
        {
            var existente = await _contexto.OrdensServico
                .FirstOrDefaultAsync(o => o.Id == id, cancelamento);

            if (existente is null)
            {
                return null;
            }

            var cliente = await ResolverClienteAsync(entrada, cancelamento, existente);
            var status = StatusOrdemServico.Normalizar(entrada.Status ?? existente.Status);
            var marca = string.IsNullOrWhiteSpace(entrada.Marca) ? existente.Marca : entrada.Marca.Trim();
            var modelo = string.IsNullOrWhiteSpace(entrada.Modelo) ? existente.Modelo : entrada.Modelo.Trim();
            var tipo = string.IsNullOrWhiteSpace(entrada.TipoAparelho) ? existente.TipoAparelho : entrada.TipoAparelho.Trim();
            var aparelho = string.IsNullOrWhiteSpace(entrada.Aparelho)
                ? $"{marca} {modelo}".Trim()
                : entrada.Aparelho.Trim();

            var itensServico = entrada.ItensServico is not null
                ? await MontarItensAsync(entrada.ItensServico, cancelamento)
                : existente.ItensServico;

            var manterBaixa = status != StatusOrdemServico.Cancelada
                && (StatusOrdemServico.ExigeBaixaEstoque(status)
                    || existente.ItensPeca.Any(p => p.EstoqueBaixado));

            var itensPeca = await MontarEReconciliarPecasAsync(
                entrada.ItensPeca,
                existente.ItensPeca,
                manterBaixa,
                reutilizarAnterioresQuandoNulo: true,
                existente.Id,
                existente.Numero,
                cancelamento);

            var valorBase = entrada.Valor ?? existente.Valor;
            var valor = CalcularValor(valorBase, itensServico, itensPeca);
            var valorAnterior = existente.Valor;

            existente.ClienteId = cliente.Id;
            existente.Cliente = cliente.Nome;
            existente.ContatoCliente = cliente.Telefone;
            existente.TipoAparelho = tipo;
            existente.Marca = marca;
            existente.Modelo = modelo;
            existente.Aparelho = string.IsNullOrWhiteSpace(aparelho) ? tipo : aparelho;
            existente.EstadoAparelho = string.IsNullOrWhiteSpace(entrada.EstadoAparelho)
                ? existente.EstadoAparelho
                : entrada.EstadoAparelho.Trim();
            existente.Problema = string.IsNullOrWhiteSpace(entrada.Problema) ? existente.Problema : entrada.Problema.Trim();
            existente.Status = status;
            existente.Prioridade = entrada.Prioridade ?? existente.Prioridade;
            existente.Valor = valor;
            existente.ItensServico = itensServico;
            existente.ItensPeca = itensPeca;
            existente.Prazo = entrada.Prazo ?? existente.Prazo;

            if (!string.IsNullOrWhiteSpace(entrada.FormaPagamento))
            {
                existente.FormaPagamento = entrada.FormaPagamento.Trim();
            }

            if (entrada.TecnicoUsuarioId is not null)
            {
                existente.TecnicoUsuarioId = string.IsNullOrWhiteSpace(entrada.TecnicoUsuarioId)
                    ? null
                    : entrada.TecnicoUsuarioId.Trim();
            }

            existente.DataSaida = status == StatusOrdemServico.Entregue
                ? entrada.DataSaida ?? existente.DataSaida ?? DateOnly.FromDateTime(DateTime.Today)
                : entrada.DataSaida;

            if (status == StatusOrdemServico.Entregue && !existente.Pago && valor > 0m)
            {
                await RegistrarRecebimentoCaixaAsync(existente, cancelamento);
            }
            else if (status == StatusOrdemServico.Cancelada && existente.Pago)
            {
                await EstornarRecebimentoCaixaAsync(existente, valorAnterior, cancelamento);
            }

            await _contexto.SaveChangesAsync(cancelamento);

            if (transacao is not null)
            {
                await transacao.CommitAsync(cancelamento);
            }

            return existente.ParaDto();
        }
        catch
        {
            if (transacao is not null)
            {
                await transacao.RollbackAsync(cancelamento);
            }

            throw;
        }
    }

    public async Task<bool> RemoverAsync(string id, CancellationToken cancelamento = default)
    {
        await using var transacao = _contexto.Database.IsRelational()
            ? await _contexto.Database.BeginTransactionAsync(cancelamento)
            : null;

        try
        {
            var existente = await _contexto.OrdensServico
                .FirstOrDefaultAsync(o => o.Id == id, cancelamento);

            if (existente is null)
            {
                return false;
            }

            foreach (var peca in existente.ItensPeca.Where(p => p.EstoqueBaixado))
            {
                var produto = await _contexto.Produtos
                    .FirstOrDefaultAsync(p => p.Id == peca.ProdutoId, cancelamento);

                if (produto is not null)
                {
                    var estoqueAnterior = produto.Estoque;
                    produto.Estoque += peca.Quantidade;

                    _contexto.MovimentosEstoque.Add(new MovimentoEstoque
                    {
                        ProdutoId = produto.Id,
                        Tipo = TiposMovimentoEstoque.EstornoOs,
                        Quantidade = peca.Quantidade,
                        EstoqueAnterior = estoqueAnterior,
                        EstoqueAtual = produto.Estoque,
                        ReferenciaId = existente.Id,
                        Observacao = $"Devolução de peça por exclusão da {existente.Numero}",
                        CriadoEm = DateTime.UtcNow,
                    });
                }
            }

            _contexto.OrdensServico.Remove(existente);
            await _contexto.SaveChangesAsync(cancelamento);

            if (transacao is not null)
            {
                await transacao.CommitAsync(cancelamento);
            }

            return true;
        }
        catch
        {
            if (transacao is not null)
            {
                await transacao.RollbackAsync(cancelamento);
            }

            throw;
        }
    }

    public async Task<ResultadoWhatsAppDto> NotificarWhatsAppAsync(
        string id,
        string? evento = null,
        CancellationToken cancelamento = default)
    {
        var ordem = await _repositorio.ObterPorIdAsync(id, cancelamento)
            ?? throw new RecursoNaoEncontradoException("Ordem de serviço não encontrada.");

        if (_servicoWhatsApp is null)
        {
            var texto = ServicoWhatsApp.MontarMensagem(ordem, evento ?? "atualizacao");
            var destino = TelefoneCliente.ParaWhatsApp(ordem.ContatoCliente);
            var url = string.IsNullOrWhiteSpace(destino)
                ? null
                : $"https://wa.me/{destino}?text={Uri.EscapeDataString(texto)}";
            return new ResultadoWhatsAppDto(false, false, url, texto);
        }

        return await _servicoWhatsApp.NotificarAsync(ordem, evento ?? "atualizacao", cancelamento);
    }

    private async Task RegistrarRecebimentoCaixaAsync(OrdemServico ordem, CancellationToken cancelamento)
    {
        var jaRegistrado = await _contexto.MovimentosCaixa.AnyAsync(
            m => m.Origem == OrigensMovimentoCaixa.OrdemServico
                && m.ReferenciaId == ordem.Id
                && m.Tipo == TiposMovimentoCaixa.Entrada,
            cancelamento);

        ordem.FormaPagamento = string.IsNullOrWhiteSpace(ordem.FormaPagamento)
            ? FormasPagamento.Dinheiro
            : ordem.FormaPagamento;
        ordem.Pago = true;
        ordem.PagoEm ??= DateTime.UtcNow;

        if (jaRegistrado)
        {
            return;
        }

        var sessaoAberta = await _contexto.SessoesCaixa
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Status == StatusSessaoCaixa.Aberta, cancelamento);

        _contexto.MovimentosCaixa.Add(new MovimentoCaixa
        {
            Tipo = TiposMovimentoCaixa.Entrada,
            Valor = ordem.Valor,
            Origem = OrigensMovimentoCaixa.OrdemServico,
            ReferenciaId = ordem.Id,
            FormaPagamento = ordem.FormaPagamento,
            SessaoCaixaId = sessaoAberta?.Id,
            Descricao = $"Recebimento {ordem.Numero} ({ordem.FormaPagamento})",
            CriadoEm = DateTime.UtcNow,
        });
    }

    private async Task EstornarRecebimentoCaixaAsync(
        OrdemServico ordem,
        decimal valorEstorno,
        CancellationToken cancelamento)
    {
        ordem.Pago = false;
        ordem.PagoEm = null;

        if (valorEstorno <= 0m)
        {
            return;
        }

        var sessaoAberta = await _contexto.SessoesCaixa
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Status == StatusSessaoCaixa.Aberta, cancelamento);

        _contexto.MovimentosCaixa.Add(new MovimentoCaixa
        {
            Tipo = TiposMovimentoCaixa.Saida,
            Valor = valorEstorno,
            Origem = OrigensMovimentoCaixa.OrdemServico,
            ReferenciaId = ordem.Id,
            FormaPagamento = ordem.FormaPagamento,
            SessaoCaixaId = sessaoAberta?.Id,
            Descricao = $"Estorno {ordem.Numero} (OS cancelada)",
            CriadoEm = DateTime.UtcNow,
        });
    }

    private async Task<List<ItemPecaOrdemServico>> MontarEReconciliarPecasAsync(
        List<ItemPecaOrdemServicoEntradaDto>? pecasEntrada,
        List<ItemPecaOrdemServico> pecasAnteriores,
        bool manterBaixa,
        bool reutilizarAnterioresQuandoNulo,
        string ordemId,
        string numeroOs,
        CancellationToken cancelamento)
    {
        var jaBaixado = new Dictionary<string, int>();
        foreach (var anterior in pecasAnteriores.Where(p => p.EstoqueBaixado))
        {
            jaBaixado[anterior.ProdutoId] = jaBaixado.GetValueOrDefault(anterior.ProdutoId) + anterior.Quantidade;
        }

        List<ItemPecaOrdemServico> novasPecas;

        if (pecasEntrada is null)
        {
            novasPecas = reutilizarAnterioresQuandoNulo
                ? pecasAnteriores
                    .Select(p => new ItemPecaOrdemServico
                    {
                        ProdutoId = p.ProdutoId,
                        Nome = p.Nome,
                        Quantidade = p.Quantidade,
                        PrecoUnitario = p.PrecoUnitario,
                        PrecoCusto = p.PrecoCusto,
                        EstoqueBaixado = manterBaixa,
                    })
                    .ToList()
                : [];
        }
        else
        {
            novasPecas = [];
            foreach (var entrada in pecasEntrada)
            {
                if (string.IsNullOrWhiteSpace(entrada.ProdutoId))
                {
                    throw new RegraNegocioException("Informe o produto de cada peça da ordem.");
                }

                if (entrada.Quantidade <= 0)
                {
                    throw new RegraNegocioException("A quantidade de cada peça deve ser maior que zero.");
                }

                var produto = await _contexto.Produtos
                    .FirstOrDefaultAsync(p => p.Id == entrada.ProdutoId, cancelamento)
                    ?? throw new RecursoNaoEncontradoException($"Produto '{entrada.ProdutoId}' não encontrado.");

                var precoUnitario = entrada.PrecoUnitario ?? produto.Preco;
                if (precoUnitario < 0)
                {
                    throw new RegraNegocioException("O preço unitário da peça não pode ser negativo.");
                }

                novasPecas.Add(new ItemPecaOrdemServico
                {
                    ProdutoId = produto.Id,
                    Nome = string.IsNullOrWhiteSpace(entrada.Nome) ? produto.Nome : entrada.Nome.Trim(),
                    Quantidade = entrada.Quantidade,
                    PrecoUnitario = precoUnitario,
                    PrecoCusto = produto.PrecoCusto,
                    EstoqueBaixado = manterBaixa,
                });
            }
        }

        var desejado = new Dictionary<string, int>();
        if (manterBaixa)
        {
            foreach (var item in novasPecas)
            {
                desejado[item.ProdutoId] = desejado.GetValueOrDefault(item.ProdutoId) + item.Quantidade;
            }
        }

        foreach (var produtoId in jaBaixado.Keys.Union(desejado.Keys))
        {
            var delta = desejado.GetValueOrDefault(produtoId) - jaBaixado.GetValueOrDefault(produtoId);
            if (delta == 0)
            {
                continue;
            }

            var produto = await _contexto.Produtos
                .FirstOrDefaultAsync(p => p.Id == produtoId, cancelamento);

            if (delta > 0)
            {
                if (produto is null)
                {
                    throw new RecursoNaoEncontradoException($"Produto '{produtoId}' não encontrado.");
                }

                if (produto.Estoque < delta)
                {
                    throw new RegraNegocioException(
                        $"Estoque insuficiente para a peça '{produto.Nome}'. Disponível: {produto.Estoque}.");
                }

                var estoqueAnterior = produto.Estoque;
                produto.Estoque -= delta;

                _contexto.MovimentosEstoque.Add(new MovimentoEstoque
                {
                    ProdutoId = produto.Id,
                    Tipo = TiposMovimentoEstoque.OrdemServico,
                    Quantidade = -delta,
                    EstoqueAnterior = estoqueAnterior,
                    EstoqueAtual = produto.Estoque,
                    ReferenciaId = ordemId,
                    Observacao = $"Peça utilizada na {numeroOs}",
                    CriadoEm = DateTime.UtcNow,
                });
            }
            else if (produto is not null)
            {
                var estoqueAnterior = produto.Estoque;
                produto.Estoque += -delta;

                _contexto.MovimentosEstoque.Add(new MovimentoEstoque
                {
                    ProdutoId = produto.Id,
                    Tipo = TiposMovimentoEstoque.EstornoOs,
                    Quantidade = -delta,
                    EstoqueAnterior = estoqueAnterior,
                    EstoqueAtual = produto.Estoque,
                    ReferenciaId = ordemId,
                    Observacao = $"Devolução de peça da {numeroOs}",
                    CriadoEm = DateTime.UtcNow,
                });
            }
        }

        return novasPecas;
    }

    private async Task<List<ItemOrdemServico>> MontarItensAsync(
        List<ItemOrdemServicoEntradaDto>? itensEntrada,
        CancellationToken cancelamento)
    {
        if (itensEntrada is null || itensEntrada.Count == 0)
        {
            return [];
        }

        var itens = new List<ItemOrdemServico>();

        foreach (var itemEntrada in itensEntrada)
        {
            if (string.IsNullOrWhiteSpace(itemEntrada.ServicoId))
            {
                throw new RegraNegocioException("Informe o serviço de cada item da ordem.");
            }

            var servico = await _repositorioServico.ObterPorIdAsync(itemEntrada.ServicoId, cancelamento)
                ?? throw new RecursoNaoEncontradoException($"Serviço '{itemEntrada.ServicoId}' não encontrado.");

            if (itemEntrada.ValorCobrado < 0)
            {
                throw new RegraNegocioException("O valor cobrado do item não pode ser negativo.");
            }

            itens.Add(new ItemOrdemServico
            {
                ServicoId = servico.Id,
                Nome = string.IsNullOrWhiteSpace(itemEntrada.Nome) ? servico.Nome : itemEntrada.Nome.Trim(),
                Descricao = string.IsNullOrWhiteSpace(itemEntrada.Descricao) ? servico.Descricao : itemEntrada.Descricao.Trim(),
                ValorCobrado = itemEntrada.ValorCobrado,
            });
        }

        return itens;
    }

    private static decimal CalcularValor(
        decimal valorInformado,
        List<ItemOrdemServico> itensServico,
        List<ItemPecaOrdemServico> itensPeca)
    {
        return itensServico.Count > 0 || itensPeca.Count > 0
            ? itensServico.Sum(item => item.ValorCobrado) + itensPeca.Sum(peca => peca.Total)
            : valorInformado;
    }

    private async Task<Cliente> ResolverClienteAsync(
        OrdemServicoEntradaDto entrada,
        CancellationToken cancelamento,
        OrdemServico? existente = null)
    {
        var nome = (entrada.Cliente ?? existente?.Cliente ?? string.Empty).Trim();
        var telefone = TelefoneCliente.SomenteDigitos(entrada.ContatoCliente ?? existente?.ContatoCliente);
        var temDadosCliente = !string.IsNullOrWhiteSpace(entrada.Cliente)
            || !string.IsNullOrWhiteSpace(entrada.ContatoCliente);

        if (temDadosCliente)
        {
            if (string.IsNullOrWhiteSpace(nome) || !TelefoneCliente.EhValido(telefone))
            {
                throw new RegraNegocioException("Informe o cliente da ordem de serviço com um telefone válido.");
            }

            var porTelefone = await _repositorioCliente.ObterPorTelefoneAsync(telefone, cancelamento);
            if (porTelefone is not null)
            {
                if (!string.Equals(porTelefone.Nome, nome, StringComparison.OrdinalIgnoreCase))
                {
                    porTelefone.Nome = nome;
                    await _repositorioCliente.AtualizarAsync(porTelefone, cancelamento);
                }

                return porTelefone;
            }

            var vinculadoId = !string.IsNullOrWhiteSpace(entrada.ClienteId)
                ? entrada.ClienteId
                : existente?.ClienteId;

            if (!string.IsNullOrWhiteSpace(vinculadoId))
            {
                var vinculado = await _repositorioCliente.ObterPorIdAsync(vinculadoId, cancelamento);
                if (vinculado is not null)
                {
                    vinculado.Nome = nome;
                    vinculado.Telefone = telefone;
                    await _repositorioCliente.AtualizarAsync(vinculado, cancelamento);
                    return vinculado;
                }
            }

            return await _repositorioCliente.CriarAsync(
                new Cliente
                {
                    Nome = nome,
                    Telefone = telefone,
                },
                cancelamento);
        }

        if (!string.IsNullOrWhiteSpace(entrada.ClienteId))
        {
            var cadastrado = await _repositorioCliente.ObterPorIdAsync(entrada.ClienteId, cancelamento);
            if (cadastrado is null)
            {
                throw new RecursoNaoEncontradoException("Cliente não encontrado.");
            }

            return cadastrado;
        }

        if (!string.IsNullOrWhiteSpace(existente?.ClienteId))
        {
            var atual = await _repositorioCliente.ObterPorIdAsync(existente.ClienteId, cancelamento);
            if (atual is not null)
            {
                return atual;
            }
        }

        throw new RegraNegocioException("Informe o cliente da ordem de serviço com um telefone válido.");
    }

    private static void Validar(OrdemServicoEntradaDto entrada, bool atualizacao = false)
    {
        if (!atualizacao && string.IsNullOrWhiteSpace(entrada.Problema))
        {
            throw new RegraNegocioException("Descreva o defeito ou as observações do aparelho.");
        }

        if (!atualizacao && string.IsNullOrWhiteSpace(entrada.Marca) && string.IsNullOrWhiteSpace(entrada.Aparelho))
        {
            throw new RegraNegocioException("Informe a marca ou o aparelho da ordem de serviço.");
        }

        if (entrada.Valor is < 0)
        {
            throw new RegraNegocioException("O valor da ordem de serviço não pode ser negativo.");
        }

        if (entrada.Status is not null && !StatusOrdemServico.EhValido(entrada.Status))
        {
            throw new RegraNegocioException($"Status inválido: {entrada.Status}.");
        }

        if (entrada.Prioridade is not null && !PrioridadesOrdemServico.EhValida(entrada.Prioridade))
        {
            throw new RegraNegocioException($"Prioridade inválida: {entrada.Prioridade}.");
        }

        if (entrada.TipoAparelho is not null && !TiposAparelho.EhValido(entrada.TipoAparelho))
        {
            throw new RegraNegocioException($"Tipo de aparelho inválido: {entrada.TipoAparelho}.");
        }

        if (entrada.EstadoAparelho is not null && !EstadosAparelho.EhValido(entrada.EstadoAparelho))
        {
            throw new RegraNegocioException($"Estado do aparelho inválido: {entrada.EstadoAparelho}.");
        }

        if (!string.IsNullOrWhiteSpace(entrada.FormaPagamento) && !FormasPagamento.EhValida(entrada.FormaPagamento.Trim()))
        {
            throw new RegraNegocioException($"Forma de pagamento inválida: {entrada.FormaPagamento}.");
        }
    }
}
