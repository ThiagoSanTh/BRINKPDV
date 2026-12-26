using Microsoft.EntityFrameworkCore;
using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Dominio.Repositorios;
using PDV.Infraestrutura.Contexto;
using PDV.Servico.Dtos;
using PDV.Servico.Interfaces;
using PDV.Servico.Mapeamentos;

namespace PDV.Servico.Servicos;

public class ServicoCaixa : IServicoCaixa
{
    private readonly IRepositorioMovimentoCaixa _repositorio;
    private readonly PdvDbContext _contexto;

    public ServicoCaixa(IRepositorioMovimentoCaixa repositorio, PdvDbContext contexto)
    {
        _repositorio = repositorio;
        _contexto = contexto;
    }

    public async Task<ResumoCaixaDto> ObterResumoAsync(CancellationToken cancelamento = default)
    {
        var sessaoAberta = await _contexto.SessoesCaixa
            .AsNoTracking()
            .FirstOrDefaultAsync(sessao => sessao.Status == StatusSessaoCaixa.Aberta, cancelamento);

        IReadOnlyList<MovimentoCaixa> movimentos;

        if (sessaoAberta is not null)
        {
            movimentos = await _contexto.MovimentosCaixa
                .AsNoTracking()
                .Where(movimento => movimento.SessaoCaixaId == sessaoAberta.Id)
                .OrderByDescending(movimento => movimento.CriadoEm)
                .ToListAsync(cancelamento);
        }
        else
        {
            movimentos = await _repositorio.ObterDeHojeAsync(cancelamento);
        }

        var entradas = movimentos
            .Where(movimento => movimento.Tipo == TiposMovimentoCaixa.Entrada)
            .Sum(movimento => movimento.Valor);

        var entradasManuais = movimentos
            .Where(movimento =>
                movimento.Tipo == TiposMovimentoCaixa.Entrada
                && movimento.Origem is OrigensMovimentoCaixa.Manual or OrigensMovimentoCaixa.Abertura)
            .Sum(movimento => movimento.Valor);

        var entradasVendas = movimentos
            .Where(movimento =>
                movimento.Tipo == TiposMovimentoCaixa.Entrada
                && movimento.Origem == OrigensMovimentoCaixa.Venda)
            .Sum(movimento => movimento.Valor);

        var entradasOs = movimentos
            .Where(movimento =>
                movimento.Tipo == TiposMovimentoCaixa.Entrada
                && movimento.Origem == OrigensMovimentoCaixa.OrdemServico)
            .Sum(movimento => movimento.Valor);

        var saidas = movimentos
            .Where(movimento => movimento.Tipo == TiposMovimentoCaixa.Saida)
            .Sum(movimento => movimento.Valor);

        return new ResumoCaixaDto(
            entradas,
            saidas,
            entradas - saidas,
            movimentos.Select(movimento => movimento.ParaDto()).ToList(),
            entradasManuais,
            entradasVendas,
            entradasOs,
            sessaoAberta?.ParaDto());
    }

    public async Task<MovimentoCaixaDto> RegistrarAsync(MovimentoCaixaEntradaDto entrada, CancellationToken cancelamento = default)
    {
        if (!TiposMovimentoCaixa.EhValido(entrada.Tipo))
        {
            throw new RegraNegocioException("O tipo do movimento deve ser entrada ou saida.");
        }

        if (entrada.Valor <= 0)
        {
            throw new RegraNegocioException("Digite um valor válido.");
        }

        var sessaoAberta = await _contexto.SessoesCaixa
            .AsNoTracking()
            .FirstOrDefaultAsync(sessao => sessao.Status == StatusSessaoCaixa.Aberta, cancelamento);

        var movimento = new MovimentoCaixa
        {
            Tipo = entrada.Tipo,
            Valor = entrada.Valor,
            Origem = OrigensMovimentoCaixa.Manual,
            SessaoCaixaId = sessaoAberta?.Id,
            Descricao = string.IsNullOrWhiteSpace(entrada.Descricao) ? null : entrada.Descricao.Trim(),
            CriadoEm = DateTime.UtcNow,
        };

        var criado = await _repositorio.CriarAsync(movimento, cancelamento);
        return criado.ParaDto();
    }

    public async Task<SessaoCaixaDto> AbrirSessaoAsync(
        AbrirCaixaDto entrada,
        string? usuarioId = null,
        CancellationToken cancelamento = default)
    {
        if (entrada.SaldoInicial < 0)
        {
            throw new RegraNegocioException("O saldo inicial não pode ser negativo.");
        }

        var jaAberta = await _contexto.SessoesCaixa
            .AnyAsync(sessao => sessao.Status == StatusSessaoCaixa.Aberta, cancelamento);

        if (jaAberta)
        {
            throw new RegraNegocioException("Já existe um caixa aberto.");
        }

        var agora = DateTime.UtcNow;
        var sessao = new SessaoCaixa
        {
            UsuarioAberturaId = string.IsNullOrWhiteSpace(usuarioId) ? null : usuarioId,
            AbertaEm = agora,
            SaldoInicial = entrada.SaldoInicial,
            Observacao = string.IsNullOrWhiteSpace(entrada.Observacao) ? null : entrada.Observacao.Trim(),
            Status = StatusSessaoCaixa.Aberta,
        };

        _contexto.SessoesCaixa.Add(sessao);

        if (entrada.SaldoInicial > 0)
        {
            _contexto.MovimentosCaixa.Add(new MovimentoCaixa
            {
                Tipo = TiposMovimentoCaixa.Entrada,
                Valor = entrada.SaldoInicial,
                Origem = OrigensMovimentoCaixa.Abertura,
                SessaoCaixaId = sessao.Id,
                FormaPagamento = FormasPagamento.Dinheiro,
                Descricao = "Saldo inicial (abertura de caixa)",
                CriadoEm = agora,
            });
        }

        await _contexto.SaveChangesAsync(cancelamento);
        return sessao.ParaDto();
    }

    public async Task<SessaoCaixaDto> FecharSessaoAsync(
        FecharCaixaDto entrada,
        string? usuarioId = null,
        CancellationToken cancelamento = default)
    {
        if (entrada.SaldoInformado < 0)
        {
            throw new RegraNegocioException("O saldo informado não pode ser negativo.");
        }

        var sessao = await _contexto.SessoesCaixa
            .FirstOrDefaultAsync(s => s.Status == StatusSessaoCaixa.Aberta, cancelamento)
            ?? throw new RegraNegocioException("Não há nenhum caixa aberto para fechar.");

        var movimentos = await _contexto.MovimentosCaixa
            .AsNoTracking()
            .Where(m => m.SessaoCaixaId == sessao.Id)
            .ToListAsync(cancelamento);

        var entradas = movimentos
            .Where(m => m.Tipo == TiposMovimentoCaixa.Entrada)
            .Sum(m => m.Valor);

        var saidas = movimentos
            .Where(m => m.Tipo == TiposMovimentoCaixa.Saida)
            .Sum(m => m.Valor);

        var saldoEsperado = entradas - saidas;

        sessao.UsuarioFechamentoId = string.IsNullOrWhiteSpace(usuarioId) ? null : usuarioId;
        sessao.FechadaEm = DateTime.UtcNow;
        sessao.SaldoEsperado = saldoEsperado;
        sessao.SaldoInformado = entrada.SaldoInformado;
        sessao.Diferenca = entrada.SaldoInformado - saldoEsperado;
        sessao.Observacao = string.IsNullOrWhiteSpace(entrada.Observacao)
            ? sessao.Observacao
            : entrada.Observacao.Trim();
        sessao.Status = StatusSessaoCaixa.Fechada;

        await _contexto.SaveChangesAsync(cancelamento);
        return sessao.ParaDto();
    }

    public async Task<IReadOnlyList<SessaoCaixaDto>> ListarSessoesAsync(
        DateOnly? inicio = null,
        DateOnly? fim = null,
        CancellationToken cancelamento = default)
    {
        var consulta = _contexto.SessoesCaixa.AsNoTracking().AsQueryable();

        if (inicio.HasValue)
        {
            var inicioUtc = DateTime.SpecifyKind(inicio.Value.ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc);
            consulta = consulta.Where(s => s.AbertaEm >= inicioUtc);
        }

        if (fim.HasValue)
        {
            var fimUtc = DateTime.SpecifyKind(fim.Value.AddDays(1).ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc);
            consulta = consulta.Where(s => s.AbertaEm < fimUtc);
        }

        var sessoes = await consulta
            .OrderByDescending(s => s.AbertaEm)
            .ToListAsync(cancelamento);

        return sessoes.Select(s => s.ParaDto()).ToList();
    }
}
