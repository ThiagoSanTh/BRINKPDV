import { Barcode, Search, X } from "lucide-react-native";
import { forwardRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";

export const BuscaUnificada = forwardRef<
  TextInput,
  {
    valor: string;
    aoMudar: (texto: string) => void;
    aoEnviar: () => void;
    aoLimpar: () => void;
    quantidadeResultados?: number;
    filtroAtivo?: boolean;
  }
>(function BuscaUnificada(
  { valor, aoMudar, aoEnviar, aoLimpar, quantidadeResultados, filtroAtivo },
  ref,
) {
  const { cores } = useTema();
  const [focado, setFocado] = useState(false);

  return (
    <View style={{ gap: espaco.xs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: espaco.sm,
          minHeight: 52,
          paddingHorizontal: espaco.md,
          borderWidth: focado ? 2 : 1,
          borderColor: focado ? cores.foco : cores.campo,
          borderRadius: raio.grande,
          backgroundColor: cores.cartao,
        }}
      >
        <Search size={20} color={focado ? cores.primaria : cores.suaveTexto} />
        <TextInput
          ref={ref}
          testID="input-product-search"
          value={valor}
          onChangeText={aoMudar}
          placeholder="Buscar ou escanear: nome, SKU ou código de barras"
          placeholderTextColor={cores.suaveTexto}
          autoFocus
          returnKeyType="search"
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          onSubmitEditing={aoEnviar}
          onKeyPress={(e) => {
            if (e.nativeEvent.key === "Escape") {
              aoLimpar();
            }
          }}
          style={{
            flex: 1,
            color: cores.texto,
            fontFamily: familia.principal,
            fontSize: fonte.md,
            minHeight: 48,
            outlineStyle: "none",
          } as never}
        />
        {valor ? (
          <Pressable
            testID="button-clear-search"
            onPress={aoLimpar}
            hitSlop={8}
            style={{
              width: 32,
              height: 32,
              borderRadius: raio.cheio,
              backgroundColor: cores.suave,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={16} color={cores.texto} />
          </Pressable>
        ) : (
          <Barcode size={20} color={cores.suaveTexto} />
        )}
      </View>

      {filtroAtivo && typeof quantidadeResultados === "number" ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: espaco.xs }}>
          <Text
            testID="badge-search-results"
            style={{
              color: cores.suaveTexto,
              fontFamily: familia.principal,
              fontSize: fonte.xs,
            }}
          >
            {`${quantidadeResultados} ${quantidadeResultados === 1 ? "produto encontrado" : "produtos encontrados"}`}
          </Text>
          <Text style={{ color: cores.suaveTexto, fontFamily: familia.mono, fontSize: fonte.xs }}>
            Enter adiciona • Esc limpa
          </Text>
        </View>
      ) : null}
    </View>
  );
});
