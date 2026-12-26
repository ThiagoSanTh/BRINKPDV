using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PDV.Dominio.Entidades;
using PDV.Servico.Dtos;
using PDV.Servico.Interfaces;

namespace PDV.WebApi.Controllers;

[ApiController]
[Authorize(Roles = FuncoesUsuario.PapeisVendas)]
[Route("api/produtos")]
public class ProdutosController : ControllerBase
{
    private readonly IServicoProduto _servico;

    public ProdutosController(IServicoProduto servico)
    {
        _servico = servico;
    }

    [HttpGet]
    [Authorize(Roles = FuncoesUsuario.PapeisClientes)]
    public async Task<ActionResult<IReadOnlyList<ProdutoDto>>> Listar(
        [FromQuery] string? categoria,
        CancellationToken cancelamento)
    {
        return Ok(await _servico.ListarAsync(categoria, cancelamento));
    }

    [HttpGet("categorias")]
    [Authorize(Roles = FuncoesUsuario.PapeisClientes)]
    public async Task<ActionResult<IReadOnlyList<CategoriaResumoDto>>> ListarCategorias(CancellationToken cancelamento)
    {
        return Ok(await _servico.ListarCategoriasAsync(cancelamento));
    }

    [HttpPut("categorias/renomear")]
    [Authorize(Roles = FuncoesUsuario.PapeisGestao)]
    public async Task<ActionResult<RenomearCategoriaResultadoDto>> RenomearCategoria(
        RenomearCategoriaDto entrada,
        CancellationToken cancelamento)
    {
        return Ok(await _servico.RenomearCategoriaAsync(entrada, cancelamento));
    }

    [HttpGet("{id}")]
    [Authorize(Roles = FuncoesUsuario.PapeisClientes)]
    public async Task<ActionResult<ProdutoDto>> Obter(string id, CancellationToken cancelamento)
    {
        var produto = await _servico.ObterAsync(id, cancelamento);
        return produto is null ? NotFound(new { mensagem = "Produto não encontrado." }) : Ok(produto);
    }

    [HttpGet("{id}/movimentos")]
    [Authorize(Roles = FuncoesUsuario.PapeisClientes)]
    public async Task<ActionResult<IReadOnlyList<MovimentoEstoqueDto>>> ListarMovimentos(
        string id,
        CancellationToken cancelamento)
    {
        return Ok(await _servico.ListarMovimentosAsync(id, cancelamento));
    }

    [HttpPost("{id}/ajuste-estoque")]
    [Authorize(Roles = FuncoesUsuario.PapeisGestao)]
    public async Task<ActionResult<ProdutoDto>> AjustarEstoque(
        string id,
        AjusteEstoqueEntradaDto entrada,
        CancellationToken cancelamento)
    {
        var usuarioId = User.FindFirstValue(JwtRegisteredClaimNames.Sub)
            ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Ok(await _servico.AjustarEstoqueAsync(id, entrada, usuarioId, cancelamento));
    }

    [HttpPost]
    public async Task<ActionResult<ProdutoDto>> Criar(ProdutoEntradaDto entrada, CancellationToken cancelamento)
    {
        var produto = await _servico.CriarAsync(entrada, cancelamento);
        return CreatedAtAction(nameof(Obter), new { id = produto.Id }, produto);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<ProdutoDto>> Atualizar(string id, ProdutoEntradaDto entrada, CancellationToken cancelamento)
    {
        var produto = await _servico.AtualizarAsync(id, entrada, cancelamento);
        return produto is null ? NotFound(new { mensagem = "Produto não encontrado." }) : Ok(produto);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Remover(string id, CancellationToken cancelamento)
    {
        var removido = await _servico.RemoverAsync(id, cancelamento);
        return removido ? NoContent() : NotFound(new { mensagem = "Produto não encontrado." });
    }
}
