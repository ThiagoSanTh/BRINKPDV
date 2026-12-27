import { Pressable, ScrollView, Text } from "react-native";

import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";

export function ChipsCategorias({
  categorias,
  ativa,
  aoSelecionar,
}: {
  categorias: string[];
  ativa: string;
  aoSelecionar: (categoria: string) => void;
}) {
  const { cores } = useTema();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: espaco.sm, paddingVertical: 2 }}
    >
      {categorias.map((categoria) => {
        const selecionado = ativa === categoria;
        const rotulo = categoria === "todas" ? "Todas" : categoria;

        return (
          <Pressable
            key={categoria}
            testID={`chip-category-${categoria}`}
            onPress={() => aoSelecionar(categoria)}
            style={({ pressed }) => ({
              minHeight: 36,
              paddingHorizontal: espaco.md,
              borderRadius: raio.cheio,
              borderWidth: 1,
              borderColor: selecionado ? cores.primaria : cores.borda,
              backgroundColor: selecionado ? cores.primaria : cores.cartao,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text
              style={{
                color: selecionado ? cores.primariaTexto : cores.texto,
                fontFamily: familia.principal,
                fontSize: fonte.sm,
                fontWeight: selecionado ? "700" : "500",
              }}
            >
              {rotulo}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
