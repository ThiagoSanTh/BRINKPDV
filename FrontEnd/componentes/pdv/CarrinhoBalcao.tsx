import { ShoppingCart, X } from "lucide-react-native";
import { RefObject } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { ItemCarrinhoPdv } from "../../lib/pdv";
import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";
import { ItemCarrinhoBalcao } from "./ItemCarrinhoBalcao";
import { PainelPagamento } from "./PainelPagamento";

export function CarrinhoBalcao({
  itens,
  quantidadeItens,
  subtotal,
  descontoTotal,
  total,
  formaPagamento,
  aoMudarFormaPagamento,
  valorRecebido,
  aoMudarValorRecebido,
  observacao,
  aoMudarObservacao,
  aoIncrementar,
  aoDecrementar,
  aoRemover,
  aoMudarDesconto,
  aoMudarPreco,
  aoLimpar,
  aoFinalizar,
  enviando,
  podeFinalizar,
  impressaoAutomatica,
  ultimoDescontoRef,
  aoFechar,
}: {
  itens: ItemCarrinhoPdv[];
  quantidadeItens: number;
  subtotal: number;
  descontoTotal: number;
  total: number;
  formaPagamento: string;
  aoMudarFormaPagamento: (forma: string) => void;
  valorRecebido: string;
  aoMudarValorRecebido: (valor: string) => void;
  observacao: string;
  aoMudarObservacao: (texto: string) => void;
  aoIncrementar: (id: string) => void;
  aoDecrementar: (id: string) => void;
  aoRemover: (id: string) => void;
  aoMudarDesconto: (id: string, valor: number) => void;
  aoMudarPreco: (id: string, valor: number) => void;
  aoLimpar: () => void;
  aoFinalizar: () => void;
  enviando: boolean;
  podeFinalizar: boolean;
  impressaoAutomatica: boolean;
  ultimoDescontoRef?: RefObject<TextInput | null>;
  aoFechar?: () => void;
}) {
  const { cores } = useTema();

  return (
    <View
      testID="card-shopping-cart"
      style={{
        flex: 1,
        borderWidth: 1,
        borderColor: cores.cartaoBorda,
        borderRadius: raio.grande,
        backgroundColor: cores.cartao,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: espaco.md,
          paddingVertical: espaco.sm,
          borderBottomWidth: 1,
          borderBottomColor: cores.borda,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.xs }}>
          <ShoppingCart size={18} color={cores.primaria} />
          <Text style={{ color: cores.texto, fontFamily: familia.principal, fontSize: fonte.md, fontWeight: "700" }}>
            {`Carrinho (${quantidadeItens})`}
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
          {itens.length > 0 ? (
            <Pressable onPress={aoLimpar} hitSlop={6}>
              <Text style={{ color: cores.perigo, fontFamily: familia.principal, fontSize: fonte.xs, fontWeight: "600" }}>
                Limpar
              </Text>
            </Pressable>
          ) : null}

          {aoFechar ? (
            <Pressable
              testID="button-close-cart-sheet"
              onPress={aoFechar}
              hitSlop={8}
              style={{
                width: 30,
                height: 30,
                borderRadius: raio.cheio,
                backgroundColor: cores.suave,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={16} color={cores.texto} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: espaco.sm, gap: espaco.xs, flexGrow: itens.length === 0 ? 1 : undefined }}
        keyboardShouldPersistTaps="handled"
      >
        {itens.length === 0 ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: espaco.xl, gap: espaco.xs }}>
            <ShoppingCart size={36} color={cores.suaveTexto} />
            <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.base, fontWeight: "600" }}>
              Carrinho vazio
            </Text>
            <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.xs, textAlign: "center" }}>
              Toque em um produto ou escaneie um código
            </Text>
          </View>
        ) : (
          itens.map((item, indice) => (
            <ItemCarrinhoBalcao
              key={item.id}
              ref={indice === itens.length - 1 ? ultimoDescontoRef : undefined}
              item={item}
              aoIncrementar={aoIncrementar}
              aoDecrementar={aoDecrementar}
              aoRemover={aoRemover}
              aoMudarDesconto={aoMudarDesconto}
              aoMudarPreco={aoMudarPreco}
            />
          ))
        )}
      </ScrollView>

      <PainelPagamento
        subtotal={subtotal}
        descontoTotal={descontoTotal}
        total={total}
        formaPagamento={formaPagamento}
        aoMudarFormaPagamento={aoMudarFormaPagamento}
        valorRecebido={valorRecebido}
        aoMudarValorRecebido={aoMudarValorRecebido}
        observacao={observacao}
        aoMudarObservacao={aoMudarObservacao}
        aoFinalizar={aoFinalizar}
        enviando={enviando}
        desabilitado={!podeFinalizar}
        impressaoAutomatica={impressaoAutomatica}
      />
    </View>
  );
}
