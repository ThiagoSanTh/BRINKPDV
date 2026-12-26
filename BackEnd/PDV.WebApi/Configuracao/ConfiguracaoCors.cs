namespace PDV.WebApi.Configuracao;

public static class ConfiguracaoCors
{
    public static string[] ResolverOrigens(IConfiguration configuracao)
    {
        var origensSecao = configuracao.GetSection("Cors:OrigensPermitidas").Get<string[]>() ?? [];
        var origensEnv = (configuracao["CORS_ORIGENS"] ?? string.Empty)
            .Split([',', ';'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        return origensSecao
            .Concat(origensEnv)
            .Select(origem => origem.Trim().TrimEnd('/'))
            .Where(origem => !string.IsNullOrWhiteSpace(origem))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
    }
}
