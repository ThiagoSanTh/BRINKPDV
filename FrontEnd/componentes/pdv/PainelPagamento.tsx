import { ChevronDown, ChevronUp, CreditCard } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { moeda, paraNumero } from "../../lib/formato";
import { formasPagamento } from "../../lib/tipos";
import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";
import { Botao } from "../ui/Botao";
import { AreaTexto, Campo } from "../ui/Campo";

export function PainelPagamento({
  subtotal,
  descontoTotal,
  total,
  formaPagamento,
  aoMudarFormaPagamento,
  valorRecebido,
  aoMudarValorRecebido,
  observacao,
  aoMudarObservacao,
  aoFinalizar,
  enviando,
  desabilitado,
  impressaoAutomatica,
}: {
  subtotal: number;
  descontoTotal: number;
  total: number;
  formaPagamento: string;
  aoMudarFormaPagamento: (forma: string) => void;
  valorRecebido: string;
  aoMudarValorRecebido: (valor: string) => void;
  observacao: string;
  aoMudarObservacao: (texto: string) => void;
  aoFinalizar: () => void;
  enviando: boolean;
  desabilitado: boolean;
  impressaoAutomatica: boolean;
}) {
  const { cores } = useTema();
  const [mostrarObs, setMostrarObs] = useState(false);

  const recebidoNum = valorRecebido ? paraNumero(valorRecebido) : 0;
  const troco = recebidoNum - total;
  const ehDinheiro = formaPagamento === "Dinheiro";

  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: cores.borda,
        padding: espaco.md,
        gap: espaco.sm,
        backgroundColor: cores.cartao,
      }}
    >
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.xs }}>
            Subtotal
          </Text>
          <Text style={{ color: cores.texto, fontFamily: familia.mono, fontSize: fonte.xs }}>
            {moeda(subtotal)}
          </Text>
        </View>

        {descontoTotal > 0 ? (
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.xs }}>
              Desconto
            </Text>
            <Text style={{ color: cores.perigo, fontFamily: familia.mono, fontSize: fonte.xs }}>
              {`- ${moeda(descontoTotal)}`}
            </Text>
          </View>
        ) : null}

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "baseline",
            paddingTop: 2,
          }}
        >
          <Text style={{ color: cores.texto, fontFamily: familia.principal, fontSize: fonte.md, fontWeight: "700" }}>
            TOTAL
          </Text>
          <Text
            testID="text-cart-total"
            style={{
              color: cores.primaria,
              fontFamily: familia.mono,
              fontSize: fonte.xxxl,
              fontWeight: "600",
            }}
          >
            {moeda(total)}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.xs }}>
        {formasPagamento.map((forma) => {
          const ativo = formaPagamento === forma;
          return (
            <Pressable
              key={forma}
              testID={`payment-method-${forma}`}
              onPress={() => aoMudarFormaPagamento(forma)}
              style={({ pressed }) => ({
                flex: 1,
                minWidth: 74,
                minHeight: 40,
                borderRadius: raio.medio,
                borderWidth: 1,
                borderColor: ativo ? cores.primaria : cores.borda,
                backgroundColor: ativo ? cores.primaria : cores.fundo,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{
                  color: ativo ? cores.primariaTexto : cores.texto,
                  fontFamily: familia.principal,
                  fontSize: fonte.sm,
                  fontWeight: ativo ? "700" : "600",
                }}
              >
                {forma}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {ehDinheiro ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
          <View style={{ flex: 1 }}>
            <Campo
              testID="input-payment-amount"
              valor={valorRecebido}
              onChange={aoMudarValorRecebido}
              placeholder="Valor recebido"
              teclado="decimal-pad"
            />
          </View>
          <View style={{ alignItems: "flex-end", minWidth: 96 }}>
            <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.xs }}>
              Troco
            </Text>
            <Text
              testID="text-change"
              style={{
                color: valorRecebido && troco >= 0 ? cores.sucesso : cores.suaveTexto,
                fontFamily: familia.mono,
                fontSize: fonte.md,
                fontWeight: "700",
              }}
            >
              {valorRecebido && troco >= 0 ? moeda(troco) : "R$ 0,00"}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={{ gap: espaco.xs }}>
        <Pressable
          onPress={() => setMostrarObs((atual) => !atual)}
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 2 }}
        >
          <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.xs, fontWeight: "600" }}>
            {observacao ? "Observação (preenchida)" : "Adicionar observação"}
          </Text>
          {mostrarObs ? (
            <ChevronUp size={14} color={cores.suaveTexto} />
          ) : (
            <ChevronDown size={14} color={cores.suaveTexto} />
          )}
        </Pressable>

        {mostrarObs ? (
          <AreaTexto
            testID="textarea-observation"
            valor={observacao}
            onChange={aoMudarObservacao}
            placeholder="Observações sobre a venda..."
          />
        ) : null}
      </View>

      <Botao
        testID="button-checkout"
        titulo={impressaoAutomatica ? "Finalizar venda" : "Finalizar venda"}
        tamanho="grande"
        larguraTotal
        carregando={enviando}
        desabilitado={desabilitado}
        icone={<CreditCard size={18} color={cores.primariaTexto} />}
        onPress={aoFinalizar}
      />
    </View>
  );
}
