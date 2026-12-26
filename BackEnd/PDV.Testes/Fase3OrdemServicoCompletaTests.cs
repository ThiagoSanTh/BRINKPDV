using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Repositorio;
using PDV.Servico.Dtos;
using PDV.Servico.Servicos;

namespace PDV.Testes;

public class Fase3OrdemServicoCompletaTests
{
    [Fact]
    public async Task CriarEAvancarOsComPeca_DeveBaixarEstoqueUmaUnicaVezESomarValor()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var peca = new Produto { Sku = "TELA-A54", Nome = "Tela Galaxy A54", Categoria = "Peças", Preco = 300m, PrecoCusto = 150m, Estoque = 5 };
        var maoDeObra = new ServicoCatalogo { Nome = "Troca de Tela", PrecoPadrao = 120m, Ativo = true };
        contexto.Produtos.Add(peca);
        contexto.Servicos.Add(maoDeObra);
        await contexto.SaveChangesAsync();

        var servico = CriarServicoOs(contexto);

        // Cria em Orçamento: ainda não baixa estoque
        var criada = await servico.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "Pedro",
            ContatoCliente = "11988887777",
            Marca = "Samsung",
            Modelo = "A54",
            Problema = "Display quebrado",
            Status = StatusOrdemServico.Orcamento,
            ItensServico = [new ItemOrdemServicoEntradaDto { ServicoId = maoDeObra.Id, ValorCobrado = 120m }],
            ItensPeca = [new ItemPecaOrdemServicoEntradaDto { ProdutoId = peca.Id, Quantidade = 2, PrecoUnitario = 300m }],
        });

        Assert.Equal(720m, criada.Valor);
        Assert.Equal(5, (await contexto.Produtos.FindAsync(peca.Id))!.Estoque);
        Assert.All(criada.ItensPeca, item => Assert.False(item.EstoqueBaixado));

        // Avança para Em Andamento: baixa 2 unidades
        var emAndamento = await servico.AtualizarAsync(criada.Id, new OrdemServicoEntradaDto
        {
            Status = StatusOrdemServico.EmAndamento,
        });

        Assert.NotNull(emAndamento);
        Assert.Equal(3, (await contexto.Produtos.FindAsync(peca.Id))!.Estoque);
        Assert.All(emAndamento!.ItensPeca, item => Assert.True(item.EstoqueBaixado));

        // Avança para Pronto para retirada: NÃO baixa novamente (idempotente)
        var pronta = await servico.AtualizarAsync(criada.Id, new OrdemServicoEntradaDto
        {
            Status = StatusOrdemServico.ProntoParaRetirada,
        });

        Assert.NotNull(pronta);
        Assert.Equal(3, (await contexto.Produtos.FindAsync(peca.Id))!.Estoque);
    }

    [Fact]
    public async Task CancelarOsAposBaixa_DeveDevolverPecasAoEstoque()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var peca = new Produto { Sku = "BAT-IP13", Nome = "Bateria iPhone 13", Categoria = "Peças", Preco = 250m, Estoque = 4 };
        contexto.Produtos.Add(peca);
        await contexto.SaveChangesAsync();

        var servico = CriarServicoOs(contexto);

        var criada = await servico.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "Lucas",
            ContatoCliente = "11977776666",
            Marca = "Apple",
            Modelo = "iPhone 13",
            Problema = "Bateria estufada",
            Status = StatusOrdemServico.EmAndamento,
            ItensPeca = [new ItemPecaOrdemServicoEntradaDto { ProdutoId = peca.Id, Quantidade = 1, PrecoUnitario = 250m }],
        });

        Assert.Equal(3, (await contexto.Produtos.FindAsync(peca.Id))!.Estoque);

        var cancelada = await servico.AtualizarAsync(criada.Id, new OrdemServicoEntradaDto
        {
            Status = StatusOrdemServico.Cancelada,
        });

        Assert.NotNull(cancelada);
        Assert.Equal(4, (await contexto.Produtos.FindAsync(peca.Id))!.Estoque);
        Assert.All(cancelada!.ItensPeca, item => Assert.False(item.EstoqueBaixado));
    }

    [Fact]
    public async Task EntregarOs_DeveGerarEntradaIdempotenteNoCaixaEPersistirTecnicoEFormaPagamento()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var servico = CriarServicoOs(contexto);
        var servicoCaixa = new ServicoCaixa(new RepositorioMovimentoCaixa(contexto), contexto);
        await servicoCaixa.AbrirSessaoAsync(new AbrirCaixaDto { SaldoInicial = 0m }, "op-1");

        var criada = await servico.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "Carla",
            ContatoCliente = "11966665555",
            Marca = "Motorola",
            Modelo = "G84",
            Problema = "Limpeza química",
            Status = StatusOrdemServico.ProntoParaRetirada,
            Valor = 180m,
            TecnicoUsuarioId = "tec-01",
            FormaPagamento = FormasPagamento.Pix,
        });

        Assert.False(criada.Pago);
        Assert.Equal("tec-01", criada.TecnicoUsuarioId);

        var entregue1 = await servico.AtualizarAsync(criada.Id, new OrdemServicoEntradaDto
        {
            Status = StatusOrdemServico.Entregue,
            FormaPagamento = FormasPagamento.Pix,
        });

        Assert.NotNull(entregue1);
        Assert.True(entregue1!.Pago);
        Assert.NotNull(entregue1.PagoEm);
        Assert.Equal(FormasPagamento.Pix, entregue1.FormaPagamento);

        // Atualizar novamente em Entregue não deve duplicar movimento no caixa
        await servico.AtualizarAsync(criada.Id, new OrdemServicoEntradaDto
        {
            Status = StatusOrdemServico.Entregue,
        });

        var resumo = await servicoCaixa.ObterResumoAsync();
        Assert.Equal(180m, resumo.EntradasOs);
        Assert.Equal(180m, resumo.Saldo);
        Assert.Single(resumo.Movimentos, m => m.Origem == OrigensMovimentoCaixa.OrdemServico && m.ReferenciaId == criada.Id);
    }

    [Fact]
    public async Task NotificarWhatsAppAsync_SemTokenConfigurado_DeveRetornarUrlFallback()
    {
        await using var contexto = FabricaContextoTeste.Criar();
        var servico = CriarServicoOs(contexto);

        var criada = await servico.CriarAsync(new OrdemServicoEntradaDto
        {
            Cliente = "Fernanda",
            ContatoCliente = "11955554444",
            Marca = "Xiaomi",
            Modelo = "Poco X6",
            Problema = "Troca de conector",
            Valor = 140m,
        });

        var resultado = await servico.NotificarWhatsAppAsync(criada.Id, "status");

        Assert.False(resultado.Enviado);
        Assert.False(resultado.Configurado);
        Assert.NotNull(resultado.UrlWhatsApp);
        Assert.Contains("wa.me/5511955554444", resultado.UrlWhatsApp);
    }

    private static ServicoOrdemServico CriarServicoOs(PDV.Infraestrutura.Contexto.PdvDbContext contexto)
    {
        var whatsapp = new ServicoWhatsApp(new RepositorioConfiguracaoLoja(contexto), new HttpClient());
        return new ServicoOrdemServico(
            new RepositorioOrdemServico(contexto),
            new RepositorioCliente(contexto),
            new RepositorioServico(contexto),
            contexto,
            whatsapp);
    }
}
