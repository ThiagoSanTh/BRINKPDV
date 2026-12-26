export type NomeTema = "claro" | "escuro";

export const marca = {
  sinalLima: "#C6FF3D",
  tinta: "#10130C",
  tintaSuave: "#1A1F15",
  papel: "#F7F8F2",
  limaProfundo: "#3F6212",
} as const;

export type Paleta = {
  fundo: string;
  texto: string;
  borda: string;
  cartao: string;
  cartaoTexto: string;
  cartaoBorda: string;
  barraLateral: string;
  barraLateralTexto: string;
  barraLateralTextoSuave: string;
  barraLateralBorda: string;
  barraLateralDestaque: string;
  barraLateralDestaqueTexto: string;
  barraLateralPressionado: string;
  primaria: string;
  primariaTexto: string;
  secundaria: string;
  secundariaTexto: string;
  suave: string;
  suaveTexto: string;
  destaque: string;
  destaqueTexto: string;
  perigo: string;
  perigoTexto: string;
  campo: string;
  foco: string;
  marca: string;
  marcaTexto: string;
  tinta: string;
  grafico1: string;
  grafico2: string;
  grafico3: string;
  grafico4: string;
  grafico5: string;
  sucesso: string;
  alerta: string;
  sombra: string;
};

export const paletas: Record<NomeTema, Paleta> = {
  claro: {
    fundo: marca.papel,
    texto: "#141810",
    borda: "#DCE0D2",
    cartao: "#FFFFFF",
    cartaoTexto: "#141810",
    cartaoBorda: "#E5E8DC",
    barraLateral: marca.tinta,
    barraLateralTexto: "#F7F8F2",
    barraLateralTextoSuave: "rgba(247, 248, 242, 0.62)",
    barraLateralBorda: "#232A1C",
    barraLateralDestaque: marca.sinalLima,
    barraLateralDestaqueTexto: marca.tinta,
    barraLateralPressionado: "rgba(255, 255, 255, 0.08)",
    primaria: marca.limaProfundo,
    primariaTexto: "#FFFFFF",
    secundaria: "#E7EBE0",
    secundariaTexto: "#1F2618",
    suave: "#ECEFE5",
    suaveTexto: "#58604E",
    destaque: "#E4F2C4",
    destaqueTexto: marca.limaProfundo,
    perigo: "#DC2626",
    perigoTexto: "#FFFFFF",
    campo: "#C8CEBC",
    foco: "#65A30D",
    marca: marca.sinalLima,
    marcaTexto: marca.tinta,
    tinta: marca.tinta,
    grafico1: "#4D7C0F",
    grafico2: "#0F766E",
    grafico3: "#B45309",
    grafico4: "#2563EB",
    grafico5: "#DC2626",
    sucesso: "#15803D",
    alerta: "#B45309",
    sombra: "rgba(16, 19, 12, 0.08)",
  },
  escuro: {
    fundo: marca.tinta,
    texto: "#F4F6EE",
    borda: "#262D1F",
    cartao: marca.tintaSuave,
    cartaoTexto: "#F4F6EE",
    cartaoBorda: "#262D1F",
    barraLateral: marca.tinta,
    barraLateralTexto: "#F7F8F2",
    barraLateralTextoSuave: "rgba(247, 248, 242, 0.62)",
    barraLateralBorda: "#232A1C",
    barraLateralDestaque: marca.sinalLima,
    barraLateralDestaqueTexto: marca.tinta,
    barraLateralPressionado: "rgba(255, 255, 255, 0.08)",
    primaria: marca.sinalLima,
    primariaTexto: marca.tinta,
    secundaria: "#242B1D",
    secundariaTexto: "#F4F6EE",
    suave: "#20261A",
    suaveTexto: "#A3AD98",
    destaque: "#28331B",
    destaqueTexto: marca.sinalLima,
    perigo: "#EF4444",
    perigoTexto: "#FFFFFF",
    campo: "#343E2B",
    foco: marca.sinalLima,
    marca: marca.sinalLima,
    marcaTexto: marca.tinta,
    tinta: marca.tinta,
    grafico1: marca.sinalLima,
    grafico2: "#2DD4BF",
    grafico3: "#FBBF24",
    grafico4: "#60A5FA",
    grafico5: "#F87171",
    sucesso: "#4ADE80",
    alerta: "#FBBF24",
    sombra: "rgba(0, 0, 0, 0.45)",
  },
};

export const familia = {
  principal: "Archivo",
  mono: "IBM Plex Mono",
} as const;

export const raio = {
  pequeno: 6,
  medio: 8,
  grande: 12,
  cheio: 999,
};

export const espaco = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const fonte = {
  xs: 12,
  sm: 13,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
};

export const larguraBarraLateral = 256;

export const limiteDesktop = 1024;
