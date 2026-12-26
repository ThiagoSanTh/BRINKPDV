namespace PDV.Servico.Dtos;

public record ProdutoDto(
    string Id,
    string Sku,
    string Nome,
    string Categoria,
    decimal Preco,
    decimal? PrecoCusto,
    int Estoque,
    string? CodigoBarras,
    string? Imagem,
    bool EstoqueBaixo,
    int EstoqueMinimo = 10);

public class ProdutoEntradaDto
{
    public string Sku { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public decimal Preco { get; set; }
    public decimal? PrecoCusto { get; set; }
    public int Estoque { get; set; }
    public int EstoqueMinimo { get; set; } = 10;
    public string? CodigoBarras { get; set; }
    public string? Imagem { get; set; }
}

public record MovimentoEstoqueDto(
    string Id,
    string ProdutoId,
    string Tipo,
    int Quantidade,
    int EstoqueAnterior,
    int EstoqueAtual,
    string? ReferenciaId,
    string? Observacao,
    string? UsuarioId,
    DateTime CriadoEm);

public class AjusteEstoqueEntradaDto
{
    public string Tipo { get; set; } = "ajuste";
    public int Quantidade { get; set; }
    public string? Observacao { get; set; }
}
