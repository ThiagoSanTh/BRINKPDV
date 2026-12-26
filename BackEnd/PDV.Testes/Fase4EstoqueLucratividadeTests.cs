using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Repositorio;
using PDV.Servico.Dtos;
using PDV.Servico.Servicos;

namespace PDV.Testes;

public class Fase4EstoqueLucratividadeTests
{
    [Fact]
    public async Task EstoqueMinimo_ConfiguravelPorProduto_DeveDeterminarEstoqueBaixo()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var servico = new ServicoProduto(new RepositorioProduto(contexto), contexto);

        var p1 = await servico.CriarAsync(new ProdutoEntradaDto
        {
            Sku = "MIN-3",
            Nome = "Película 3D",
            Categoria = "Acessórios",
            Preco = 25m,
            Estoque = 4,
            EstoqueMinimo = 3,
        });

        var p2 = await servico.CriarAsync(new ProdutoEntradaDto
        {
            Sku = "MIN-15",
            Nome = "Cabo Tipo-C",
            Categoria = "Cabos",
            Preco = 30m,
            Estoque = 12,
            EstoqueMinimo = 15,
        });

        Assert.False(p1.EstoqueBaixo);
        Assert.Equal(3, p1.EstoqueMinimo);

        Assert.True(p2.EstoqueBaixo);
        Assert.Equal(15, p2.EstoqueMinimo);
    }

    [Fact]
    public async Task MovimentoEstoque_DeveRegistrarEntradaVendaEstornoAjusteEOs()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var servicoProduto = new ServicoProduto(new RepositorioProduto(contexto), contexto);

        // 1. Criação com estoque inicial = 10 -> movimento de entrada (+10)
        var produto = await servicoProduto.CriarAsync(new ProdutoEntradaDto
        {
            Sku = "AUD-01",
            Nome = "SSD 480GB",
            Categoria = "Hardware",
            Preco = 280m,
            PrecoCusto = 180m,
            Estoque = 10,
            EstoqueMinimo = 5,
        });

        // 2. Entrada de compra (+5 -> 15)
        var aposCompra = await servicoProduto.AjustarEstoqueAsync(
            produto.Id,
            new AjusteEstoqueEntradaDto
            {
                Tipo = TiposMovimentoEstoque.Entrada,
                Quantidade = 5,
                Observacao = "Nota fiscal 123",
            },
            "admin-1");
        Assert.Equal(15, aposCompra.Estoque);

        // 3. Venda PDV (-3 -> 12) e estorno (+3 -> 15)
        var servicoVenda = new ServicoVenda(
            new RepositorioVenda(contexto),
            new RepositorioProduto(contexto),
            new RepositorioVendedor(contexto),
            contexto);

        var venda = await servicoVenda.RegistrarAsync(new VendaEntradaDto
        {
            FormaPagamento = FormasPagamento.Pix,
            Itens = [new ItemVendaEntradaDto { ProdutoId = produto.Id, Quantidade = 3 }],
        });

        Assert.Equal(180m, venda.Itens[0].PrecoCustoUnitario);
        Assert.Equal(12, (await contexto.Produtos.FindAsync(produto.Id))!.Estoque);

        await servicoVenda.CancelarAsync(venda.Id, new CancelarVendaDto { Motivo = "Teste estorno" }, "admin-1");
        Assert.Equal(15, (await contexto.Produtos.FindAsync(produto.Id))!.Estoque);

        // 4. Ajuste de inventário exato (para 14 -> delta -1)
        var aposInventario = await servicoProduto.AjustarEstoqueAsync(
            produto.Id,
            new AjusteEstoqueEntradaDto
            {
                Tipo = TiposMovimentoEstoque.Ajuste,
                Quantidade = 14,
                Observacao = "Contagem física",
            },
            "admin-1");
        Assert.Equal(14, aposInventario.Estoque);

        // 5. Baixa em OS (-2 -> 12)
        var servicoOs = new ServicoOrdemServico(
            new RepositorioOrdemServico(contexto),
            new RepositorioCliente(contexto),
            new RepositorioServico(contexto),
            contexto);

        await servicoOs.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "Roberto",
            ContatoCliente = "11944443333",
            Marca = "Dell",
            Modelo = "Inspiron",
            Problema = "Upgrade SSD",
            Status = StatusOrdemServico.EmAndamento,
            ItensPeca = [new ItemPecaOrdemServicoEntradaDto { ProdutoId = produto.Id, Quantidade = 2 }],
        });

        Assert.Equal(12, (await contexto.Produtos.FindAsync(produto.Id))!.Estoque);

        var movimentos = await servicoProduto.ListarMovimentosAsync(produto.Id);
        Assert.Equal(6, movimentos.Count);
        Assert.Contains(movimentos, m => m.Tipo == TiposMovimentoEstoque.Venda && m.Quantidade == -3);
        Assert.Contains(movimentos, m => m.Tipo == TiposMovimentoEstoque.EstornoVenda && m.Quantidade == 3);
        Assert.Contains(movimentos, m => m.Tipo == TiposMovimentoEstoque.Ajuste && m.Quantidade == -1 && m.EstoqueAtual == 14);
        Assert.Contains(movimentos, m => m.Tipo == TiposMovimentoEstoque.OrdemServico && m.Quantidade == -2 && m.EstoqueAtual == 12);
    }

    [Fact]
    public async Task Backup_DeveExportarMovimentosEstoqueNoManifesto()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var servicoProduto = new ServicoProduto(new RepositorioProduto(contexto), contexto);
        await servicoProduto.CriarAsync(new ProdutoEntradaDto
        {
            Sku = "BKP-01",
            Nome = "Fonte 60W",
            Categoria = "Fontes",
            Preco = 90m,
            Estoque = 3,
        });

        var servicoBackup = new ServicoBackup(contexto);
        var (arquivo, _) = await servicoBackup.CriarAsync();

        using var stream = new MemoryStream(arquivo);
        var resumo = await servicoBackup.ValidarAsync(stream);

        Assert.True(resumo.Compativel);
        Assert.Equal(1, resumo.Records["movimentos_estoque"]);
    }
}
