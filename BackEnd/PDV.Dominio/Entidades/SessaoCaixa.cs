namespace PDV.Dominio.Entidades;

public class SessaoCaixa
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string? UsuarioAberturaId { get; set; }
    public string? UsuarioFechamentoId { get; set; }
    public DateTime AbertaEm { get; set; } = DateTime.UtcNow;
    public DateTime? FechadaEm { get; set; }
    public decimal SaldoInicial { get; set; }
    public decimal? SaldoEsperado { get; set; }
    public decimal? SaldoInformado { get; set; }
    public decimal? Diferenca { get; set; }
    public string? Observacao { get; set; }
    public string Status { get; set; } = StatusSessaoCaixa.Aberta;
}

public static class StatusSessaoCaixa
{
    public const string Aberta = "aberta";
    public const string Fechada = "fechada";
}
