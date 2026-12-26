import Svg, { Path, Polygon } from "react-native-svg";

import { marca } from "../tema/tokens";

export function LogoBrink({
  tamanho = 32,
  cor = marca.sinalLima,
}: {
  tamanho?: number;
  cor?: string;
}) {
  return (
    <Svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 64 64"
      fill="none"
      accessibilityLabel="Logo BRINKPDV"
    >
      <Path
        d="M22 8 H14 a6 6 0 0 0 -6 6 v8"
        stroke={cor}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M42 8 h8 a6 6 0 0 1 6 6 v8"
        stroke={cor}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M56 42 v8 a6 6 0 0 1 -6 6 h-8"
        stroke={cor}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M22 56 h-8 a6 6 0 0 1 -6 -6 v-8"
        stroke={cor}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Polygon points="37,12 21,37 30,37 26,52 44,27 35,27" fill={cor} />
    </Svg>
  );
}
