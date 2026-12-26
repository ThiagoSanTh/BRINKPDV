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
[Route("api/caixa")]
public class CaixaController : ControllerBase
{
    private readonly IServicoCaixa _servico;

    public CaixaController(IServicoCaixa servico)
    {
        _servico = servico;
    }

    [HttpGet]
    public async Task<ActionResult<ResumoCaixaDto>> Obter(CancellationToken cancelamento)
    {
        return Ok(await _servico.ObterResumoAsync(cancelamento));
    }

    [HttpPost("movimentos")]
    public async Task<ActionResult<MovimentoCaixaDto>> Registrar(MovimentoCaixaEntradaDto entrada, CancellationToken cancelamento)
    {
        return Ok(await _servico.RegistrarAsync(entrada, cancelamento));
    }

    [HttpPost("abrir")]
    public async Task<ActionResult<SessaoCaixaDto>> Abrir(AbrirCaixaDto entrada, CancellationToken cancelamento)
    {
        return Ok(await _servico.AbrirSessaoAsync(entrada, UsuarioAtualId(), cancelamento));
    }

    [HttpPost("fechar")]
    public async Task<ActionResult<SessaoCaixaDto>> Fechar(FecharCaixaDto entrada, CancellationToken cancelamento)
    {
        return Ok(await _servico.FecharSessaoAsync(entrada, UsuarioAtualId(), cancelamento));
    }

    [HttpGet("sessoes")]
    public async Task<ActionResult<IReadOnlyList<SessaoCaixaDto>>> ListarSessoes(
        [FromQuery] DateOnly? inicio,
        [FromQuery] DateOnly? fim,
        CancellationToken cancelamento)
    {
        return Ok(await _servico.ListarSessoesAsync(inicio, fim, cancelamento));
    }

    private string? UsuarioAtualId() =>
        User.FindFirstValue(JwtRegisteredClaimNames.Sub)
        ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
}
