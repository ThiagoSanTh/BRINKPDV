using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Repositorio;
using PDV.Servico.Dtos;
using PDV.Servico.Servicos;

namespace PDV.Testes;

public class Fase2FinanceiroCaixaTests
{
    [Fact]
    public async Task RegistrarVenda_DeveGerarMovimentoCaixaAutomaticoEVincularSessaoAberta()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var produto = new Produto { Sku = "F2-1", Nome = "Fone Bluetooth", Categoria = "Áudio", Preco = 100m, Estoque = 10 };
        contexto.Produtos.Add(produto);
        await contexto.SaveChangesAsync();

        var servicoCaixa = new ServicoCaixa(new RepositorioMovimentoCaixa(contexto), contexto);
        var sessao = await servicoCaixa.AbrirSessaoAsync(new AbrirCaixaDto { SaldoInicial = 50m }, "user-1");

        var servicoVenda = new ServicoVenda(
            new RepositorioVenda(contexto),
            new RepositorioProduto(contexto),
            new RepositorioVendedor(contexto),
            contexto);

        var venda = await servicoVenda.RegistrarAsync(new VendaEntradaDto
        {
            FormaPagamento = FormasPagamento.Dinheiro,
            Itens = [new ItemVendaEntradaDto { ProdutoId = produto.Id, Quantidade = 2 }],
        });

        Assert.Equal(StatusVenda.Concluida, venda.Status);

        var resumoCaixa = await servicoCaixa.ObterResumoAsync();
        Assert.NotNull(resumoCaixa.SessaoAtual);
        Assert.Equal(sessao.Id, resumoCaixa.SessaoAtual!.Id);
        Assert.Equal(50m, resumoCaixa.EntradasManuais);
        Assert.Equal(200m, resumoCaixa.EntradasVendas);
        Assert.Equal(250m, resumoCaixa.Saldo);
        Assert.Contains(resumoCaixa.Movimentos, m => m.Origem == OrigensMovimentoCaixa.Venda && m.ReferenciaId == venda.Id);
    }

    [Fact]
    public async Task CancelarVenda_DeveDevolverEstoqueAbaterVendedorEGerarSaidaNoCaixa()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var produto = new Produto { Sku = "F2-2", Nome = "Mouse", Categoria = "Periféricos", Preco = 80m, Estoque = 5 };
        var vendedor = new Vendedor { Nome = "Carlos", Email = "carlos@loja.com", Telefone = "11999999999", Comissao = 5m };
        contexto.Produtos.Add(produto);
        contexto.Vendedores.Add(vendedor);
        await contexto.SaveChangesAsync();

        var servicoVenda = new ServicoVenda(
            new RepositorioVenda(contexto),
            new RepositorioProduto(contexto),
            new RepositorioVendedor(contexto),
            contexto);

        var venda = await servicoVenda.RegistrarAsync(new VendaEntradaDto
        {
            VendedorId = vendedor.Id,
            FormaPagamento = FormasPagamento.Pix,
            Itens = [new ItemVendaEntradaDto { ProdutoId = produto.Id, Quantidade = 2 }],
        });

        Assert.Equal(3, (await contexto.Produtos.FindAsync(produto.Id))!.Estoque);
        Assert.Equal(160m, (await contexto.Vendedores.FindAsync(vendedor.Id))!.TotalVendas);

        var cancelada = await servicoVenda.CancelarAsync(
            venda.Id,
            new CancelarVendaDto { Motivo = "Cliente desistiu" },
            "admin-1");

        Assert.Equal(StatusVenda.Cancelada, cancelada.Status);
        Assert.Equal("Cliente desistiu", cancelada.MotivoCancelamento);
        Assert.Equal(5, (await contexto.Produtos.FindAsync(produto.Id))!.Estoque);
        Assert.Equal(0m, (await contexto.Vendedores.FindAsync(vendedor.Id))!.TotalVendas);

        var servicoCaixa = new ServicoCaixa(new RepositorioMovimentoCaixa(contexto), contexto);
        var resumo = await servicoCaixa.ObterResumoAsync();
        Assert.Equal(0m, resumo.Saldo);
        Assert.Contains(resumo.Movimentos, m => m.Origem == OrigensMovimentoCaixa.EstornoVenda && m.ReferenciaId == venda.Id);
    }

    [Fact]
    public async Task CancelarVenda_DuasVezes_DeveLancarRegraNegocioException()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var produto = new Produto { Sku = "F2-3", Nome = "Teclado", Categoria = "Periféricos", Preco = 120m, Estoque = 4 };
        contexto.Produtos.Add(produto);
        await contexto.SaveChangesAsync();

        var servicoVenda = new ServicoVenda(
            new RepositorioVenda(contexto),
            new RepositorioProduto(contexto),
            new RepositorioVendedor(contexto),
            contexto);

        var venda = await servicoVenda.RegistrarAsync(new VendaEntradaDto
        {
            FormaPagamento = FormasPagamento.Credito,
            Itens = [new ItemVendaEntradaDto { ProdutoId = produto.Id, Quantidade = 1 }],
        });

        await servicoVenda.CancelarAsync(venda.Id, new CancelarVendaDto { Motivo = "Erro de digitação" }, "admin-1");

        await Assert.ThrowsAsync<RegraNegocioException>(() =>
            servicoVenda.CancelarAsync(venda.Id, new CancelarVendaDto { Motivo = "Duplicado" }, "admin-1"));
    }

    [Fact]
    public async Task AbrirEFecharCaixa_DeveCalcularSaldoEsperadoEDiferencaCorretamente()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var servicoCaixa = new ServicoCaixa(new RepositorioMovimentoCaixa(contexto), contexto);

        var aberta = await servicoCaixa.AbrirSessaoAsync(
            new AbrirCaixaDto { SaldoInicial = 100m, Observacao = "Turno manhã" },
            "op-1");

        Assert.Equal(StatusSessaoCaixa.Aberta, aberta.Status);

        await Assert.ThrowsAsync<RegraNegocioException>(() =>
            servicoCaixa.AbrirSessaoAsync(new AbrirCaixaDto { SaldoInicial = 50m }, "op-1"));

        await servicoCaixa.RegistrarAsync(new MovimentoCaixaEntradaDto
        {
            Tipo = TiposMovimentoCaixa.Entrada,
            Valor = 40m,
            Descricao = "Reforço",
        });

        await servicoCaixa.RegistrarAsync(new MovimentoCaixaEntradaDto
        {
            Tipo = TiposMovimentoCaixa.Saida,
            Valor = 15m,
            Descricao = "Sangria",
        });

        var fechada = await servicoCaixa.FecharSessaoAsync(
            new FecharCaixaDto { SaldoInformado = 120m, Observacao = "Quebra de 5 reais" },
            "op-1");

        Assert.Equal(StatusSessaoCaixa.Fechada, fechada.Status);
        Assert.Equal(125m, fechada.SaldoEsperado);
        Assert.Equal(120m, fechada.SaldoInformado);
        Assert.Equal(-5m, fechada.Diferenca);
    }
}
