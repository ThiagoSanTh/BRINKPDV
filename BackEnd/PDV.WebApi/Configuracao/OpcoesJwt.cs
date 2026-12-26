using System.Text;

namespace PDV.WebApi.Configuracao;

public class OpcoesJwt
{
    public const string Secao = "Jwt";
    public const string ChaveDesenvolvimento = "chave-de-desenvolvimento-brinkpdv-precisa-ter-32-caracteres";

    public string Chave { get; set; } = string.Empty;
    public string Emissor { get; set; } = "BRINKPDV";
    public string Audiencia { get; set; } = "BRINKPDV";
    public int HorasValidade { get; set; } = 12;

    public static OpcoesJwt Resolver(IConfiguration configuracao, bool ehDesenvolvimento)
    {
        var opcoes = configuracao.GetSection(Secao).Get<OpcoesJwt>() ?? new OpcoesJwt();

        if (string.IsNullOrWhiteSpace(opcoes.Chave))
        {
            opcoes.Chave = configuracao["PDV_JWT_CHAVE"]
                ?? configuracao["JWT_SECRET"]
                ?? string.Empty;
        }

        var chaveInvalida = string.IsNullOrWhiteSpace(opcoes.Chave)
            || Encoding.UTF8.GetByteCount(opcoes.Chave) < 32
            || (!ehDesenvolvimento && string.Equals(opcoes.Chave, ChaveDesenvolvimento, StringComparison.Ordinal));

        if (!chaveInvalida)
        {
            return opcoes;
        }

        if (ehDesenvolvimento)
        {
            opcoes.Chave = ChaveDesenvolvimento;
            return opcoes;
        }

        throw new InvalidOperationException(
            "Chave JWT ausente ou insegura em ambiente de produção. Configure 'Jwt__Chave' com pelo menos 32 bytes exclusivos.");
    }
}
