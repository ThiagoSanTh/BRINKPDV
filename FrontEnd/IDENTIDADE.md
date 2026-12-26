# Identidade Visual — BRINKPDV

## Conceito e assinatura

- **Assinatura:** `Venda. Conserta. Controla.`
- **Conceito da marca:** cantos de scanner (leitura ágil de código de barras no balcão) combinados com um raio central (velocidade de venda e de reparo na bancada).
- **Propósito:** comunicar com clareza os dois mundos da operação — vender no balcão e consertar na bancada.

## Paleta de cores

| Nome | Hex | Uso principal |
| --- | --- | --- |
| **Sinal Lima** | `#C6FF3D` | Marca, destaques, item ativo da barra lateral, ícones sobre Tinta e primária no tema escuro. |
| **Tinta** | `#10130C` | Fundo da marca, barra lateral (nos dois temas), fundo do tema escuro, ícone do app e splash. |
| **Tinta Suave** | `#1A1F15` | Superfícies elevadas e cartões no tema escuro. |
| **Papel** | `#F7F8F2` | Fundo principal do tema claro. |
| **Lima Profundo** | `#3F6212` | Cor primária de texto, ícones e botões no tema claro (garante contraste acessível sobre Papel/branco). |

### Regras de contraste

- **Nunca** use Sinal Lima (`#C6FF3D`) diretamente como texto ou ícone sobre fundo claro (`#F7F8F2` ou `#FFFFFF`). Use **Lima Profundo (`#3F6212`)**.
- Sobre fundo claro, o símbolo da marca deve sempre ficar dentro de um bloco **Tinta (`#10130C`)** arredondado.
- A barra lateral é sempre **Tinta (`#10130C`)** nos dois temas; o item ativo usa fundo **Sinal Lima (`#C6FF3D`)** com texto e ícone em **Tinta (`#10130C`)**.
- Nenhuma tela deve usar hex solto: toda cor vem dos tokens em `FrontEnd/tema/tokens.ts` (`cores.*`).

## Logo

- **Componente React Native / Web:** `FrontEnd/componentes/LogoBrink.tsx` (`react-native-svg`).
- **Arquivo vetorial PWA:** `FrontEnd/public/logo.svg`.
- **Geometria (`viewBox="0 0 64 64"`, traço `6`, pontas arredondadas):**
  - 4 cantos de scanner (`M22 8 H14 a6 6 0 0 0 -6 6 v8` e simétricos).
  - Raio central (`points="37,12 21,37 30,37 26,52 44,27 35,27"`).
- **Respiro:** manter área de proteção equivalente a pelo menos 15% da largura do bloco ao redor do símbolo (nos ícones adaptativos Android, manter o símbolo dentro da *safe zone* central).
- **Prioridade da loja:** quando a loja configurar sua própria logo nas Configurações, ela continua tendo prioridade no cabeçalho da barra lateral e nos comprovantes.

## Tipografia

- **Principal (interface e títulos):** `Archivo` (pesos `400` a `800`, fallback `system-ui`).
- **Monoespaçada (números, códigos, cupom e nota de OS):** `IBM Plex Mono` (pesos `400` a `600`, fallback `"Courier New", Courier, monospace`).
- **Carregamento multiplataforma:**
  - **Web / PWA:** Google Fonts em `FrontEnd/app/+html.tsx` com `preconnect`.
  - **Android e iOS:** pacote `expo-font` com `@expo-google-fonts/archivo` e `@expo-google-fonts/ibm-plex-mono` (embutidas em tempo de build via plugin `expo-font` em `FrontEnd/app.json` e carregadas em runtime via `useFonts` em `FrontEnd/app/_layout.tsx` para suporte ao Expo Go).
- Tokens exportados em `FrontEnd/tema/tokens.ts` via `familia`.

## Tom de voz

Direto, prático e de balcão — frases curtas, sem jargão de ERP:

- `"Venda. Conserta. Controla."`
- `"Venda • Oficina • Caixa"`
- `"Pronto para retirada"`
- `"Estoque baixo"`

## Impressos térmicos

- Comprovantes de venda (`FrontEnd/lib/comprovante.ts`) e notas de OS (`FrontEnd/lib/nota-os.ts`) são 100% preto e branco (sem depender de cor em impressora térmica).
- Incluem o rodapé discreto `BRINKPDV • VENDA. CONSERTA. CONTROLA.` em fonte monoespaçada, preservando os dados fiscais e o rodapé configurável da loja.
