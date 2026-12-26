using Microsoft.Extensions.Configuration;
using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Repositorio;
using PDV.Servico.Dtos;
using PDV.Servico.Servicos;
using PDV.WebApi.Configuracao;

namespace PDV.Testes;

public class Fase1SegurancaEstabilidadeTests
{
    [Fact]
    public void OpcoesJwt_EmProducaoSemChave_DeveLancarInvalidOperationException()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();

        Assert.Throws<InvalidOperationException>(() =>
            OpcoesJwt.Resolver(config, ehDesenvolvimento: false));
    }

    [Fact]
    public void OpcoesJwt_EmProducaoComChaveCurtaOuPadraoDev_DeveLancarInvalidOperationException()
    {
        var configCurta = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Jwt:Chave"] = "chave-curta-123" })
            .Build();

        var configDev = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Jwt:Chave"] = OpcoesJwt.ChaveDesenvolvimento })
            .Build();

        Assert.Throws<InvalidOperationException>(() =>
            OpcoesJwt.Resolver(configCurta, ehDesenvolvimento: false));

        Assert.Throws<InvalidOperationException>(() =>
            OpcoesJwt.Resolver(configDev, ehDesenvolvimento: false));
    }

    [Fact]
    public void OpcoesJwt_EmProducaoComChaveValida_DeveRetornarChaveConfigurada()
    {
        const string chaveSegura = "chave-super-segura-de-producao-com-mais-de-32-bytes-12345";
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Jwt:Chave"] = chaveSegura })
            .Build();

        var opcoes = OpcoesJwt.Resolver(config, ehDesenvolvimento: false);

        Assert.Equal(chaveSegura, opcoes.Chave);
    }

    [Fact]
    public void OpcoesJwt_EmDesenvolvimentoSemChave_DeveUsarFallbackDeDesenvolvimento()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();

        var opcoes = OpcoesJwt.Resolver(config, ehDesenvolvimento: true);

        Assert.Equal(OpcoesJwt.ChaveDesenvolvimento, opcoes.Chave);
    }

    [Fact]
    public void ConfiguracaoCors_DeveLerArrayEVariavelSeparadaPorVirgula()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Cors:OrigensPermitidas:0"] = "https://app.brinkpdv.com/",
                ["CORS_ORIGENS"] = "https://painel.brinkpdv.com, https://app.brinkpdv.com ",
            })
            .Build();

        var origens = ConfiguracaoCors.ResolverOrigens(config);

        Assert.Equal(2, origens.Length);
        Assert.Contains("https://app.brinkpdv.com", origens);
        Assert.Contains("https://painel.brinkpdv.com", origens);
    }

    [Fact]
    public async Task RegistrarVenda_ItensRepetidosAcimaDoEstoque_NaoDevePersistirVendaNemBaixaParcial()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var prodA = new Produto { Sku = "P1", Nome = "Película", Categoria = "Acessórios", Preco = 20m, Estoque = 5 };
        var prodB = new Produto { Sku = "P2", Nome = "Carregador", Categoria = "Acessórios", Preco = 50m, Estoque = 2 };
        contexto.Produtos.AddRange(prodA, prodB);
        await contexto.SaveChangesAsync();

        var servico = new ServicoVenda(
            new RepositorioVenda(contexto),
            new RepositorioProduto(contexto),
            new RepositorioVendedor(contexto),
            contexto);

        await Assert.ThrowsAsync<RegraNegocioException>(() =>
            servico.RegistrarAsync(new VendaEntradaDto
            {
                FormaPagamento = FormasPagamento.Pix,
                Itens =
                [
                    new ItemVendaEntradaDto { ProdutoId = prodA.Id, Quantidade = 3 },
                    new ItemVendaEntradaDto { ProdutoId = prodA.Id, Quantidade = 3 },
                ],
            }));

        Assert.Empty(contexto.Vendas);
        Assert.Equal(5, (await contexto.Produtos.FindAsync(prodA.Id))!.Estoque);
    }

    [Fact]
    public async Task CriarOrdemServico_AposExcluirOrdemAnterior_NaoDeveDuplicarNumero()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var servico = new ServicoOrdemServico(
            new RepositorioOrdemServico(contexto),
            new RepositorioCliente(contexto),
            new RepositorioServico(contexto),
            contexto);

        var os1 = await servico.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "Maria",
            ContatoCliente = "11999990001",
            Marca = "Samsung",
            Modelo = "A54",
            Problema = "Tela quebrada",
            Valor = 250m,
        });

        var os2 = await servico.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "João",
            ContatoCliente = "11999990002",
            Marca = "Apple",
            Modelo = "iPhone 13",
            Problema = "Bateria",
            Valor = 400m,
        });

        Assert.Equal("OS-0001", os1.Numero);
        Assert.Equal("OS-0002", os2.Numero);

        await servico.RemoverAsync(os1.Id);

        var os3 = await servico.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "Ana",
            ContatoCliente = "11999990003",
            Marca = "Xiaomi",
            Modelo = "Note 12",
            Problema = "Conector",
            Valor = 120m,
        });

        Assert.Equal("OS-0003", os3.Numero);
    }
}
