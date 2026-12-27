import { Minus, Plus, Trash2 } from "lucide-react-native";
import { forwardRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { moeda, paraNumero } from "../../lib/formato";
import { ItemCarrinhoPdv } from "../../lib/pdv";
import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";

export const ItemCarrinhoBalcao = forwardRef<
  TextInput,
  {
    item: ItemCarrinhoPdv;
    aoIncrementar: (id: string) => void;
    aoDecrementar: (id: string) => void;
    aoRemover: (id: string) => void;
    aoMudarDesconto: (id: string, valor: number) => void;
    aoMudarPreco: (id: string, valor: number) => void;
  }
>(function ItemCarrinhoBalcao(
  { item, aoIncrementar, aoDecrementar, aoRemover, aoMudarDesconto, aoMudarPreco },
  descontoRef,
) {
  const { cores } = useTema();
  const totalLinha = Math.max(0, item.preco * item.quantidade - item.desconto);

  return (
    <View
      testID={`cart-item-${item.id}`}
      style={{
        borderWidth: 1,
        borderColor: cores.borda,
        borderRadius: raio.medio,
        backgroundColor: cores.fundo,
        padding: espaco.sm,
        gap: espaco.xs,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: espaco.xs }}>
        <Text
          testID={`text-cart-item-name-${item.id}`}
          numberOfLines={2}
          style={{
            flex: 1,
            color: cores.texto,
            fontFamily: familia.principal,
            fontSize: fonte.sm,
            fontWeight: "600",
            lineHeight: 17,
          }}
        >
          {item.nome}
        </Text>

        <Pressable
          testID={`button-remove-${item.id}`}
          onPress={() => aoRemover(item.id)}
          hitSlop={6}
          style={{
            width: 28,
            height: 28,
            borderRadius: raio.pequeno,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Trash2 size={15} color={cores.perigo} />
        </Pressable>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espaco.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Pressable
            testID={`button-decrement-${item.id}`}
            onPress={() => aoDecrementar(item.id)}
            style={{
              width: 34,
              height: 34,
              borderRadius: raio.pequeno,
              borderWidth: 1,
              borderColor: cores.borda,
              backgroundColor: cores.cartao,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Minus size={14} color={cores.texto} />
          </Pressable>

          <Text
            testID={`text-quantity-${item.id}`}
            style={{
              width: 28,
              textAlign: "center",
              color: cores.texto,
              fontFamily: familia.mono,
              fontSize: fonte.base,
              fontWeight: "700",
            }}
          >
            {item.quantidade}
          </Text>

          <Pressable
            testID={`button-increment-${item.id}`}
            onPress={() => aoIncrementar(item.id)}
            style={{
              width: 34,
              height: 34,
              borderRadius: raio.pequeno,
              borderWidth: 1,
              borderColor: cores.borda,
              backgroundColor: cores.cartao,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Plus size={14} color={cores.texto} />
          </Pressable>
        </View>

        <Text
          testID={`text-total-${item.id}`}
          style={{
            color: cores.texto,
            fontFamily: familia.mono,
            fontSize: fonte.base,
            fontWeight: "700",
          }}
        >
          {moeda(totalLinha)}
        </Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.xs }}>
            Unit.
          </Text>
          <TextInput
            testID={`input-item-price-${item.id}`}
            value={String(item.preco)}
            onChangeText={(texto) => aoMudarPreco(item.id, paraNumero(texto))}
            keyboardType="decimal-pad"
            style={{
              flex: 1,
              minHeight: 28,
              paddingHorizontal: 6,
              borderWidth: 1,
              borderColor: cores.campo,
              borderRadius: raio.pequeno,
              backgroundColor: cores.cartao,
              color: cores.texto,
              fontFamily: familia.mono,
              fontSize: fonte.xs,
              outlineStyle: "none",
            } as never}
          />
        </View>

        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.xs }}>
            Desc.
          </Text>
          <TextInput
            ref={descontoRef}
            testID={`input-discount-${item.id}`}
            value={String(item.desconto)}
            onChangeText={(texto) => aoMudarDesconto(item.id, paraNumero(texto))}
            keyboardType="decimal-pad"
            style={{
              flex: 1,
              minHeight: 28,
              paddingHorizontal: 6,
              borderWidth: 1,
              borderColor: cores.campo,
              borderRadius: raio.pequeno,
              backgroundColor: cores.cartao,
              color: cores.texto,
              fontFamily: familia.mono,
              fontSize: fonte.xs,
              outlineStyle: "none",
            } as never}
          />
        </View>
      </View>
    </View>
  );
});
