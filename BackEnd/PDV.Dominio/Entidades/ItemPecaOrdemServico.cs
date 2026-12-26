namespace PDV.Dominio.Entidades;

public class ItemPecaOrdemServico
{
    public string ProdutoId { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public int Quantidade { get; set; }
    public decimal PrecoUnitario { get; set; }
    public decimal? PrecoCusto { get; set; }
    public bool EstoqueBaixado { get; set; }

    public decimal Total => Quantidade * PrecoUnitario;
}
