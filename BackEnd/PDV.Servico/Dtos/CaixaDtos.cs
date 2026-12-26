namespace PDV.Servico.Dtos;

public record MovimentoCaixaDto(
    string Id,
    string Tipo,
    decimal Valor,
    string? Descricao,
    DateTime CriadoEm,
    string Origem = "manual",
    string? ReferenciaId = null,
    string? FormaPagamento = null,
    string? SessaoCaixaId = null);

public record SessaoCaixaDto(
    string Id,
    string? UsuarioAberturaId,
    string? UsuarioFechamentoId,
    DateTime AbertaEm,
    DateTime? FechadaEm,
    decimal SaldoInicial,
    decimal? SaldoEsperado,
    decimal? SaldoInformado,
    decimal? Diferenca,
    string? Observacao,
    string Status);

public record ResumoCaixaDto(
    decimal Entradas,
    decimal Saidas,
    decimal Saldo,
    IReadOnlyList<MovimentoCaixaDto> Movimentos,
    decimal EntradasManuais = 0m,
    decimal EntradasVendas = 0m,
    decimal EntradasOs = 0m,
    SessaoCaixaDto? SessaoAtual = null);

public class MovimentoCaixaEntradaDto
{
    public string Tipo { get; set; } = string.Empty;
    public decimal Valor { get; set; }
    public string? Descricao { get; set; }
}

public class AbrirCaixaDto
{
    public decimal SaldoInicial { get; set; }
    public string? Observacao { get; set; }
}

public class FecharCaixaDto
{
    public decimal SaldoInformado { get; set; }
    public string? Observacao { get; set; }
}
