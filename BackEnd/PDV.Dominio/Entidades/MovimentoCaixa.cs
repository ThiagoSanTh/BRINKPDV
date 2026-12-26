namespace PDV.Dominio.Entidades;

public class MovimentoCaixa
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Tipo { get; set; } = TiposMovimentoCaixa.Entrada;
    public decimal Valor { get; set; }
    public string? Descricao { get; set; }
    public string Origem { get; set; } = OrigensMovimentoCaixa.Manual;
    public string? ReferenciaId { get; set; }
    public string? FormaPagamento { get; set; }
    public string? SessaoCaixaId { get; set; }
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
}

public static class TiposMovimentoCaixa
{
    public const string Entrada = "entrada";
    public const string Saida = "saida";

    public static bool EhValido(string tipo) => tipo is Entrada or Saida;
}

public static class OrigensMovimentoCaixa
{
    public const string Manual = "manual";
    public const string Venda = "venda";
    public const string EstornoVenda = "estorno_venda";
    public const string OrdemServico = "os";
    public const string Abertura = "abertura";
    public const string Fechamento = "fechamento";
}
