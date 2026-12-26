using Microsoft.EntityFrameworkCore;
using PDV.Dominio.Entidades;
using PDV.Dominio.Excecoes;
using PDV.Dominio.Repositorios;
using PDV.Infraestrutura.Contexto;
using PDV.Servico.Dtos;
using PDV.Servico.Interfaces;
using PDV.Servico.Mapeamentos;

namespace PDV.Servico.Servicos;

public class ServicoProduto : IServicoProduto
{
    private readonly IRepositorioProduto _repositorio;
    private readonly PdvDbContext? _contexto;

    public ServicoProduto(IRepositorioProduto repositorio, PdvDbContext? contexto = null)
    {
        _repositorio = repositorio;
        _contexto = contexto;
    }

    public async Task<IReadOnlyList<ProdutoDto>> ListarAsync(string? categoria = null, CancellationToken cancelamento = default)
    {
        var produtos = string.IsNullOrWhiteSpace(categoria)
            ? await _repositorio.ObterTodosAsync(cancelamento)
            : await _repositorio.ObterPorCategoriaAsync(categoria.Trim(), cancelamento);

        return produtos.Select(produto => produto.ParaDto()).ToList();
    }

    public async Task<IReadOnlyList<CategoriaResumoDto>> ListarCategoriasAsync(CancellationToken cancelamento = default)
    {
        var categorias = await _repositorio.ListarCategoriasAsync(cancelamento);
        return categorias
            .Select(categoria => new CategoriaResumoDto(categoria.Nome, categoria.Quantidade))
            .ToList();
    }

    public async Task<RenomearCategoriaResultadoDto> RenomearCategoriaAsync(
        RenomearCategoriaDto entrada,
        CancellationToken cancelamento = default)
    {
        if (string.IsNullOrWhiteSpace(entrada.NomeAtual))
        {
            throw new RegraNegocioException("Informe o nome atual da categoria.");
        }

        if (string.IsNullOrWhiteSpace(entrada.NomeNovo))
        {
            throw new RegraNegocioException("Informe o novo nome da categoria.");
        }

        var nomeAtual = entrada.NomeAtual.Trim();
        var nomeNovo = entrada.NomeNovo.Trim();

        if (string.Equals(nomeAtual, nomeNovo, StringComparison.OrdinalIgnoreCase))
        {
            throw new RegraNegocioException("O novo nome deve ser diferente do nome atual.");
        }

        var categorias = await _repositorio.ListarCategoriasAsync(cancelamento);
        var existeAtual = categorias.Any(categoria =>
            string.Equals(categoria.Nome, nomeAtual, StringComparison.OrdinalIgnoreCase));

        if (!existeAtual)
        {
            throw new RecursoNaoEncontradoException($"Categoria '{nomeAtual}' não encontrada.");
        }

        var duplicada = categorias.Any(categoria =>
            string.Equals(categoria.Nome, nomeNovo, StringComparison.OrdinalIgnoreCase));

        if (duplicada)
        {
            throw new RegraNegocioException($"Já existe uma categoria com o nome '{nomeNovo}'.");
        }

        var categoriaReal = categorias
            .First(categoria => string.Equals(categoria.Nome, nomeAtual, StringComparison.OrdinalIgnoreCase))
            .Nome;

        var atualizados = await _repositorio.RenomearCategoriaAsync(categoriaReal, nomeNovo, cancelamento);
        return new RenomearCategoriaResultadoDto(categoriaReal, nomeNovo, atualizados);
    }

    public async Task<ProdutoDto?> ObterAsync(string id, CancellationToken cancelamento = default)
    {
        var produto = await _repositorio.ObterPorIdAsync(id, cancelamento);
        return produto?.ParaDto();
    }

    public async Task<ProdutoDto> CriarAsync(ProdutoEntradaDto entrada, CancellationToken cancelamento = default)
    {
        Validar(entrada);

        var existente = await _repositorio.ObterPorSkuAsync(entrada.Sku, cancelamento);

        if (existente is not null)
        {
            throw new RegraNegocioException($"Já existe um produto com o SKU {entrada.Sku}.");
        }

        var produto = new Produto
        {
            Sku = entrada.Sku.Trim(),
            Nome = entrada.Nome.Trim(),
            Categoria = entrada.Categoria.Trim(),
            Preco = entrada.Preco,
            PrecoCusto = entrada.PrecoCusto,
            Estoque = entrada.Estoque,
            EstoqueMinimo = entrada.EstoqueMinimo,
            CodigoBarras = entrada.CodigoBarras,
            Imagem = entrada.Imagem,
        };

        var criado = await _repositorio.CriarAsync(produto, cancelamento);

        if (_contexto is not null && criado.Estoque > 0)
        {
            _contexto.MovimentosEstoque.Add(new MovimentoEstoque
            {
                ProdutoId = criado.Id,
                Tipo = TiposMovimentoEstoque.Entrada,
                Quantidade = criado.Estoque,
                EstoqueAnterior = 0,
                EstoqueAtual = criado.Estoque,
                Observacao = "Estoque inicial no cadastro",
                CriadoEm = DateTime.UtcNow,
            });
            await _contexto.SaveChangesAsync(cancelamento);
        }

        return criado.ParaDto();
    }

    public async Task<ProdutoDto?> AtualizarAsync(string id, ProdutoEntradaDto entrada, CancellationToken cancelamento = default)
    {
        Validar(entrada);

        var comMesmoSku = await _repositorio.ObterPorSkuAsync(entrada.Sku, cancelamento);

        if (comMesmoSku is not null && comMesmoSku.Id != id)
        {
            throw new RegraNegocioException($"Já existe um produto com o SKU {entrada.Sku}.");
        }

        var antes = await _repositorio.ObterPorIdAsync(id, cancelamento);
        if (antes is null)
        {
            return null;
        }

        var estoqueAnterior = antes.Estoque;

        var produto = new Produto
        {
            Id = id,
            Sku = entrada.Sku.Trim(),
            Nome = entrada.Nome.Trim(),
            Categoria = entrada.Categoria.Trim(),
            Preco = entrada.Preco,
            PrecoCusto = entrada.PrecoCusto,
            Estoque = entrada.Estoque,
            EstoqueMinimo = entrada.EstoqueMinimo,
            CodigoBarras = entrada.CodigoBarras,
            Imagem = entrada.Imagem,
        };

        var atualizado = await _repositorio.AtualizarAsync(produto, cancelamento);

        if (atualizado is not null && _contexto is not null && atualizado.Estoque != estoqueAnterior)
        {
            _contexto.MovimentosEstoque.Add(new MovimentoEstoque
            {
                ProdutoId = atualizado.Id,
                Tipo = TiposMovimentoEstoque.Ajuste,
                Quantidade = atualizado.Estoque - estoqueAnterior,
                EstoqueAnterior = estoqueAnterior,
                EstoqueAtual = atualizado.Estoque,
                Observacao = "Alteração direta no cadastro do produto",
                CriadoEm = DateTime.UtcNow,
            });
            await _contexto.SaveChangesAsync(cancelamento);
        }

        return atualizado?.ParaDto();
    }

    public Task<bool> RemoverAsync(string id, CancellationToken cancelamento = default)
    {
        return _repositorio.RemoverAsync(id, cancelamento);
    }

    public async Task<ProdutoDto> AjustarEstoqueAsync(
        string produtoId,
        AjusteEstoqueEntradaDto entrada,
        string? usuarioId = null,
        CancellationToken cancelamento = default)
    {
        if (_contexto is null)
        {
            throw new InvalidOperationException("Contexto de banco de dados indisponível para ajuste de estoque.");
        }

        var tipo = (entrada.Tipo ?? string.Empty).Trim().ToLowerInvariant();
        if (!TiposMovimentoEstoque.EhAjusteManualValido(tipo))
        {
            throw new RegraNegocioException("O tipo do ajuste deve ser entrada, saida ou ajuste.");
        }

        var produto = await _contexto.Produtos
            .FirstOrDefaultAsync(p => p.Id == produtoId, cancelamento)
            ?? throw new RecursoNaoEncontradoException("Produto não encontrado.");

        var estoqueAnterior = produto.Estoque;
        int novoEstoque;
        int delta;

        if (tipo == TiposMovimentoEstoque.Entrada)
        {
            if (entrada.Quantidade <= 0)
            {
                throw new RegraNegocioException("A quantidade de entrada deve ser maior que zero.");
            }

            delta = entrada.Quantidade;
            novoEstoque = estoqueAnterior + delta;
        }
        else if (tipo == TiposMovimentoEstoque.Saida)
        {
            if (entrada.Quantidade <= 0)
            {
                throw new RegraNegocioException("A quantidade de saída deve ser maior que zero.");
            }

            if (estoqueAnterior < entrada.Quantidade)
            {
                throw new RegraNegocioException(
                    $"Estoque insuficiente para saída. Disponível: {estoqueAnterior}.");
            }

            delta = -entrada.Quantidade;
            novoEstoque = estoqueAnterior + delta;
        }
        else
        {
            if (entrada.Quantidade < 0)
            {
                throw new RegraNegocioException("O novo estoque no ajuste não pode ser negativo.");
            }

            novoEstoque = entrada.Quantidade;
            delta = novoEstoque - estoqueAnterior;
        }

        produto.Estoque = novoEstoque;

        _contexto.MovimentosEstoque.Add(new MovimentoEstoque
        {
            ProdutoId = produto.Id,
            Tipo = tipo,
            Quantidade = delta,
            EstoqueAnterior = estoqueAnterior,
            EstoqueAtual = novoEstoque,
            Observacao = string.IsNullOrWhiteSpace(entrada.Observacao) ? null : entrada.Observacao.Trim(),
            UsuarioId = string.IsNullOrWhiteSpace(usuarioId) ? null : usuarioId,
            CriadoEm = DateTime.UtcNow,
        });

        await _contexto.SaveChangesAsync(cancelamento);
        return produto.ParaDto();
    }

    public async Task<IReadOnlyList<MovimentoEstoqueDto>> ListarMovimentosAsync(
        string produtoId,
        CancellationToken cancelamento = default)
    {
        if (_contexto is null)
        {
            return [];
        }

        var movimentos = await _contexto.MovimentosEstoque
            .AsNoTracking()
            .Where(m => m.ProdutoId == produtoId)
            .OrderByDescending(m => m.CriadoEm)
            .ToListAsync(cancelamento);

        return movimentos.Select(m => m.ParaDto()).ToList();
    }

    private static void Validar(ProdutoEntradaDto entrada)
    {
        if (string.IsNullOrWhiteSpace(entrada.Sku))
        {
            throw new RegraNegocioException("Informe o SKU do produto.");
        }

        if (string.IsNullOrWhiteSpace(entrada.Nome))
        {
            throw new RegraNegocioException("Informe o nome do produto.");
        }

        if (string.IsNullOrWhiteSpace(entrada.Categoria))
        {
            throw new RegraNegocioException("Informe a categoria do produto.");
        }

        if (entrada.Preco <= 0)
        {
            throw new RegraNegocioException("O preço do produto deve ser maior que zero.");
        }

        if (entrada.Estoque < 0)
        {
            throw new RegraNegocioException("O estoque não pode ser negativo.");
        }

        if (entrada.EstoqueMinimo < 0)
        {
            throw new RegraNegocioException("O estoque mínimo não pode ser negativo.");
        }
    }
}
