namespace PDV.Servico.Dtos;

public record ItemVendaDto(
    string ProdutoId,
    string Nome,
    int Quantidade,
    decimal PrecoUnitario,
    decimal Desconto,
    decimal Total,
    decimal? PrecoCustoUnitario = null);

public record VendaDto(
    string Id,
    string? VendedorId,
    string? VendedorNome,
    decimal Subtotal,
    decimal DescontoTotal,
    decimal Total,
    string FormaPagamento,
    string? Observacao,
    DateTime CriadoEm,
    IReadOnlyList<ItemVendaDto> Itens,
    string Status = "Concluída",
    DateTime? CanceladaEm = null,
    string? MotivoCancelamento = null,
    string? CanceladaPorUsuarioId = null);

public class ItemVendaEntradaDto
{
    public string ProdutoId { get; set; } = string.Empty;
    public int Quantidade { get; set; }
    public decimal? PrecoUnitario { get; set; }
    public decimal Desconto { get; set; }
}

public class VendaEntradaDto
{
    public string? VendedorId { get; set; }
    public string FormaPagamento { get; set; } = string.Empty;
    public string? Observacao { get; set; }
    public List<ItemVendaEntradaDto> Itens { get; set; } = [];
}

public class CancelarVendaDto
{
    public string? Motivo { get; set; }
}
