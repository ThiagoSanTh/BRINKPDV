import { LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

import { useTema } from "../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../tema/tokens";
import { Cartao } from "./ui/Cartao";

export function CartaoIndicador({
  titulo,
  valor,
  icone: Icone,
  tendencia,
  testID,
}: {
  titulo: string;
  valor: string | number;
  icone: LucideIcon;
  tendencia?: { valor: number; positiva: boolean };
  testID?: string;
}) {
  const { cores } = useTema();

  return (
    <Cartao testID={testID ?? `card-stats-${titulo.toLowerCase().replace(/\s+/g, "-")}`}>
      <View
        style={{
          padding: espaco.xl,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: espaco.lg,
        }}
      >
        <View style={{ flex: 1, gap: espaco.xs }}>
          <Text
            style={{
              color: cores.suaveTexto,
              fontFamily: familia.principal,
              fontSize: fonte.base,
              fontWeight: "500",
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            {titulo}
          </Text>
          <Text
            style={{
              color: cores.texto,
              fontFamily: familia.mono,
              fontSize: fonte.xxxl,
              fontWeight: "600",
            }}
          >
            {valor}
          </Text>
          {tendencia ? (
            <Text
              style={{
                color: tendencia.positiva ? cores.grafico2 : cores.perigo,
                fontFamily: familia.principal,
                fontSize: fonte.base,
              }}
            >
              {`${tendencia.positiva ? "+" : ""}${tendencia.valor}% desde ontem`}
            </Text>
          ) : null}
        </View>

        <View
          style={{
            height: 48,
            width: 48,
            borderRadius: raio.medio,
            backgroundColor: cores.tinta,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icone size={24} color={cores.marca} />
        </View>
      </View>
    </Cartao>
  );
}
