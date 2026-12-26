namespace PDV.Dominio.Entidades;

public class MovimentoEstoque
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string ProdutoId { get; set; } = string.Empty;
    public string Tipo { get; set; } = TiposMovimentoEstoque.Ajuste;
    public int Quantidade { get; set; }
    public int EstoqueAnterior { get; set; }
    public int EstoqueAtual { get; set; }
    public string? ReferenciaId { get; set; }
    public string? Observacao { get; set; }
    public string? UsuarioId { get; set; }
    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
}

public static class TiposMovimentoEstoque
{
    public const string Entrada = "entrada";
    public const string Saida = "saida";
    public const string Ajuste = "ajuste";
    public const string Venda = "venda";
    public const string EstornoVenda = "estorno_venda";
    public const string OrdemServico = "os";
    public const string EstornoOs = "estorno_os";

    public static bool EhAjusteManualValido(string tipo) =>
        tipo is Entrada or Saida or Ajuste;
}
