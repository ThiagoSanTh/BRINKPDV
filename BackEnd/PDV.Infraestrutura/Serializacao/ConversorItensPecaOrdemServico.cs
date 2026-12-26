using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using PDV.Dominio.Entidades;

namespace PDV.Infraestrutura.Serializacao;

public class ConversorItensPecaOrdemServico : ValueConverter<List<ItemPecaOrdemServico>, string>
{
    public ConversorItensPecaOrdemServico()
        : base(
            itens => Serializar(itens),
            texto => Desserializar(texto))
    {
    }

    private static readonly JsonSerializerOptions Opcoes = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private static string Serializar(List<ItemPecaOrdemServico> itens)
    {
        var persistidos = itens.Select(item => new ItemPecaOrdemServicoPersistido
        {
            ProdutoId = item.ProdutoId,
            Nome = item.Nome,
            Quantidade = item.Quantidade,
            PrecoUnitario = item.PrecoUnitario,
            PrecoCusto = item.PrecoCusto,
            EstoqueBaixado = item.EstoqueBaixado,
        });

        return JsonSerializer.Serialize(persistidos, Opcoes);
    }

    private static List<ItemPecaOrdemServico> Desserializar(string texto)
    {
        if (string.IsNullOrWhiteSpace(texto))
        {
            return [];
        }

        var persistidos = JsonSerializer.Deserialize<List<ItemPecaOrdemServicoPersistido>>(texto, Opcoes) ?? [];

        return persistidos
            .Select(item => new ItemPecaOrdemServico
            {
                ProdutoId = item.ProdutoId ?? string.Empty,
                Nome = item.Nome ?? string.Empty,
                Quantidade = item.Quantidade,
                PrecoUnitario = item.PrecoUnitario,
                PrecoCusto = item.PrecoCusto,
                EstoqueBaixado = item.EstoqueBaixado,
            })
            .ToList();
    }
}

public class ComparadorItensPecaOrdemServico : ValueComparer<List<ItemPecaOrdemServico>>
{
    public ComparadorItensPecaOrdemServico()
        : base(
            (esquerda, direita) => SaoIguais(esquerda, direita),
            itens => CalcularHash(itens),
            itens => itens.Select(Clonar).ToList())
    {
    }

    private static bool SaoIguais(List<ItemPecaOrdemServico>? esquerda, List<ItemPecaOrdemServico>? direita)
    {
        if (esquerda is null || direita is null)
        {
            return esquerda is null && direita is null;
        }

        if (esquerda.Count != direita.Count)
        {
            return false;
        }

        return esquerda
            .Zip(direita, (a, b) =>
                a.ProdutoId == b.ProdutoId &&
                a.Nome == b.Nome &&
                a.Quantidade == b.Quantidade &&
                a.PrecoUnitario == b.PrecoUnitario &&
                a.PrecoCusto == b.PrecoCusto &&
                a.EstoqueBaixado == b.EstoqueBaixado)
            .All(iguais => iguais);
    }

    private static int CalcularHash(List<ItemPecaOrdemServico> itens)
    {
        var hash = new HashCode();

        foreach (var item in itens)
        {
            hash.Add(item.ProdutoId);
            hash.Add(item.Nome);
            hash.Add(item.Quantidade);
            hash.Add(item.PrecoUnitario);
            hash.Add(item.PrecoCusto);
            hash.Add(item.EstoqueBaixado);
        }

        return hash.ToHashCode();
    }

    private static ItemPecaOrdemServico Clonar(ItemPecaOrdemServico item) => new()
    {
        ProdutoId = item.ProdutoId,
        Nome = item.Nome,
        Quantidade = item.Quantidade,
        PrecoUnitario = item.PrecoUnitario,
        PrecoCusto = item.PrecoCusto,
        EstoqueBaixado = item.EstoqueBaixado,
    };
}

internal sealed class ItemPecaOrdemServicoPersistido
{
    [JsonPropertyName("produtoId")]
    public string? ProdutoId { get; set; }

    [JsonPropertyName("nome")]
    public string? Nome { get; set; }

    [JsonPropertyName("quantidade")]
    public int Quantidade { get; set; }

    [JsonPropertyName("precoUnitario")]
    public decimal PrecoUnitario { get; set; }

    [JsonPropertyName("precoCusto")]
    public decimal? PrecoCusto { get; set; }

    [JsonPropertyName("estoqueBaixado")]
    public bool EstoqueBaixado { get; set; }
}
