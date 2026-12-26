using Microsoft.EntityFrameworkCore;
using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Dominio.Repositorios;
using PDV.Infraestrutura.Contexto;
using PDV.Servico.Dtos;
using PDV.Servico.Interfaces;
using PDV.Servico.Mapeamentos;

namespace PDV.Servico.Servicos;

public class ServicoVenda : IServicoVenda
{
    private readonly IRepositorioVenda _repositorioVenda;
    private readonly IRepositorioProduto _repositorioProduto;
    private readonly IRepositorioVendedor _repositorioVendedor;
    private readonly PdvDbContext _contexto;

    public ServicoVenda(
        IRepositorioVenda repositorioVenda,
        IRepositorioProduto repositorioProduto,
        IRepositorioVendedor repositorioVendedor,
        PdvDbContext contexto)
    {
        _repositorioVenda = repositorioVenda;
        _repositorioProduto = repositorioProduto;
        _repositorioVendedor = repositorioVendedor;
        _contexto = contexto;
    }

    public async Task<IReadOnlyList<VendaDto>> ListarAsync(CancellationToken cancelamento = default)
    {
        var vendas = await _repositorioVenda.ObterTodasAsync(cancelamento);
        return vendas.Select(venda => venda.ParaDto()).ToList();
    }

    public async Task<IReadOnlyList<VendaDto>> ListarDeHojeAsync(CancellationToken cancelamento = default)
    {
        var vendas = await _repositorioVenda.ObterDeHojeAsync(cancelamento);
        return vendas.Select(venda => venda.ParaDto()).ToList();
    }

    public async Task<IReadOnlyList<VendaDto>> ListarPorPeriodoAsync(DateOnly inicio, DateOnly fim, CancellationToken cancelamento = default)
    {
        var inicioUtc = inicio.ToDateTime(TimeOnly.MinValue);
        var fimUtc = fim.AddDays(1).ToDateTime(TimeOnly.MinValue);

        var vendas = await _repositorioVenda.ObterPorPeriodoAsync(inicioUtc, fimUtc, cancelamento);
        return vendas.Select(venda => venda.ParaDto()).ToList();
    }

    public async Task<VendaDto?> ObterAsync(string id, CancellationToken cancelamento = default)
    {
        var venda = await _repositorioVenda.ObterPorIdAsync(id, cancelamento);
        return venda?.ParaDto();
    }

    public async Task<VendaDto> RegistrarAsync(VendaEntradaDto entrada, CancellationToken cancelamento = default)
    {
        if (entrada.Itens.Count == 0)
        {
            throw new RegraNegocioException("A venda precisa de pelo menos um item.");
        }

        if (!FormasPagamento.EhValida(entrada.FormaPagamento))
        {
            throw new RegraNegocioException($"Forma de pagamento inválida: {entrada.FormaPagamento}.");
        }

        await using var transacao = _contexto.Database.IsRelational()
            ? await _contexto.Database.BeginTransactionAsync(cancelamento)
            : null;

        try
        {
            var itens = new List<ItemVenda>();
            var produtosPorId = new Dictionary<string, Produto>();
            var quantidadesPorProduto = new Dictionary<string, int>();

            foreach (var itemEntrada in entrada.Itens)
            {
                if (itemEntrada.Quantidade <= 0)
                {
                    throw new RegraNegocioException("A quantidade de cada item deve ser maior que zero.");
                }

                if (!produtosPorId.TryGetValue(itemEntrada.ProdutoId, out var produto))
                {
                    produto = await _contexto.Produtos
                        .FirstOrDefaultAsync(p => p.Id == itemEntrada.ProdutoId, cancelamento)
                        ?? throw new RecursoNaoEncontradoException($"Produto {itemEntrada.ProdutoId} não encontrado.");
                    produtosPorId[itemEntrada.ProdutoId] = produto;
                }

                var quantidadeAcumulada = quantidadesPorProduto.GetValueOrDefault(produto.Id) + itemEntrada.Quantidade;

                if (produto.Estoque < quantidadeAcumulada)
                {
                    throw new RegraNegocioException(
                        $"Estoque insuficiente para {produto.Nome}. Disponível: {produto.Estoque}.");
                }

                var precoUnitario = itemEntrada.PrecoUnitario ?? produto.Preco;

                if (precoUnitario <= 0)
                {
                    throw new RegraNegocioException($"O preço de {produto.Nome} deve ser maior que zero.");
                }

                var desconto = Math.Max(0, itemEntrada.Desconto);

                if (desconto > precoUnitario * itemEntrada.Quantidade)
                {
                    throw new RegraNegocioException($"O desconto de {produto.Nome} é maior que o valor do item.");
                }

                quantidadesPorProduto[produto.Id] = quantidadeAcumulada;

                itens.Add(new ItemVenda
                {
                    ProdutoId = produto.Id,
                    Nome = produto.Nome,
                    Quantidade = itemEntrada.Quantidade,
                    PrecoUnitario = precoUnitario,
                    PrecoCustoUnitario = produto.PrecoCusto,
                    Desconto = desconto,
                });
            }

            Vendedor? vendedor = null;

            if (!string.IsNullOrWhiteSpace(entrada.VendedorId))
            {
                vendedor = await _contexto.Vendedores
                    .FirstOrDefaultAsync(v => v.Id == entrada.VendedorId, cancelamento);
            }

            var agora = DateTime.UtcNow;
            var venda = new Venda
            {
                VendedorId = vendedor?.Id,
                FormaPagamento = entrada.FormaPagamento,
                Observacao = string.IsNullOrWhiteSpace(entrada.Observacao) ? null : entrada.Observacao.Trim(),
                Status = StatusVenda.Concluida,
                Itens = itens,
                CriadoEm = agora,
            };

            venda.Total = venda.CalcularTotal();

            var sessaoAberta = await _contexto.SessoesCaixa
                .AsNoTracking()
                .FirstOrDefaultAsync(sessao => sessao.Status == StatusSessaoCaixa.Aberta, cancelamento);

            _contexto.Vendas.Add(venda);

            foreach (var (produtoId, quantidade) in quantidadesPorProduto)
            {
                var produto = produtosPorId[produtoId];
                var estoqueAnterior = produto.Estoque;
                produto.Estoque -= quantidade;

                _contexto.MovimentosEstoque.Add(new MovimentoEstoque
                {
                    ProdutoId = produto.Id,
                    Tipo = TiposMovimentoEstoque.Venda,
                    Quantidade = -quantidade,
                    EstoqueAnterior = estoqueAnterior,
                    EstoqueAtual = produto.Estoque,
                    ReferenciaId = venda.Id,
                    Observacao = $"Venda PDV ({venda.FormaPagamento})",
                    CriadoEm = agora,
                });
            }

            if (vendedor is not null)
            {
                vendedor.TotalVendas += venda.Total;
            }

            _contexto.MovimentosCaixa.Add(new MovimentoCaixa
            {
                Tipo = TiposMovimentoCaixa.Entrada,
                Valor = venda.Total,
                Origem = OrigensMovimentoCaixa.Venda,
                ReferenciaId = venda.Id,
                FormaPagamento = venda.FormaPagamento,
                SessaoCaixaId = sessaoAberta?.Id,
                Descricao = $"Venda PDV ({venda.FormaPagamento})",
                CriadoEm = agora,
            });

            await _contexto.SaveChangesAsync(cancelamento);

            if (transacao is not null)
            {
                await transacao.CommitAsync(cancelamento);
            }

            venda.Vendedor = vendedor;
            return venda.ParaDto();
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

    public async Task<VendaDto> CancelarAsync(
        string id,
        CancelarVendaDto entrada,
        string? usuarioId = null,
        CancellationToken cancelamento = default)
    {
        await using var transacao = _contexto.Database.IsRelational()
            ? await _contexto.Database.BeginTransactionAsync(cancelamento)
            : null;

        try
        {
            var venda = await _contexto.Vendas
                .Include(v => v.Vendedor)
                .FirstOrDefaultAsync(v => v.Id == id, cancelamento)
                ?? throw new RecursoNaoEncontradoException($"Venda {id} não encontrada.");

            if (venda.Status == StatusVenda.Cancelada)
            {
                throw new RegraNegocioException("Esta venda já foi cancelada.");
            }

            var motivo = string.IsNullOrWhiteSpace(entrada.Motivo)
                ? "Estorno solicitado"
                : entrada.Motivo.Trim();
            var agora = DateTime.UtcNow;

            venda.Status = StatusVenda.Cancelada;
            venda.CanceladaEm = agora;
            venda.MotivoCancelamento = motivo;
            venda.CanceladaPorUsuarioId = string.IsNullOrWhiteSpace(usuarioId) ? null : usuarioId;

            foreach (var item in venda.Itens)
            {
                var produto = await _contexto.Produtos
                    .FirstOrDefaultAsync(p => p.Id == item.ProdutoId, cancelamento);

                if (produto is not null)
                {
                    var estoqueAnterior = produto.Estoque;
                    produto.Estoque += item.Quantidade;

                    _contexto.MovimentosEstoque.Add(new MovimentoEstoque
                    {
                        ProdutoId = produto.Id,
                        Tipo = TiposMovimentoEstoque.EstornoVenda,
                        Quantidade = item.Quantidade,
                        EstoqueAnterior = estoqueAnterior,
                        EstoqueAtual = produto.Estoque,
                        ReferenciaId = venda.Id,
                        UsuarioId = venda.CanceladaPorUsuarioId,
                        Observacao = $"Estorno de venda ({motivo})",
                        CriadoEm = agora,
                    });
                }
            }

            if (!string.IsNullOrWhiteSpace(venda.VendedorId))
            {
                var vendedor = venda.Vendedor
                    ?? await _contexto.Vendedores.FirstOrDefaultAsync(v => v.Id == venda.VendedorId, cancelamento);

                if (vendedor is not null)
                {
                    vendedor.TotalVendas = Math.Max(0m, vendedor.TotalVendas - venda.Total);
                }
            }

            var sessaoAberta = await _contexto.SessoesCaixa
                .AsNoTracking()
                .FirstOrDefaultAsync(sessao => sessao.Status == StatusSessaoCaixa.Aberta, cancelamento);

            _contexto.MovimentosCaixa.Add(new MovimentoCaixa
            {
                Tipo = TiposMovimentoCaixa.Saida,
                Valor = venda.Total,
                Origem = OrigensMovimentoCaixa.EstornoVenda,
                ReferenciaId = venda.Id,
                FormaPagamento = venda.FormaPagamento,
                SessaoCaixaId = sessaoAberta?.Id,
                Descricao = $"Estorno de venda ({motivo})",
                CriadoEm = DateTime.UtcNow,
            });

            await _contexto.SaveChangesAsync(cancelamento);

            if (transacao is not null)
            {
                await transacao.CommitAsync(cancelamento);
            }

            return venda.ParaDto();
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
}
