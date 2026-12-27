import { Package } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { moeda } from "../../lib/formato";
import { Produto } from "../../lib/tipos";
import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";
import { Selo } from "../ui/Selo";

export function GradeProdutosPdv({
  produtos,
  carregando,
  aoAdicionar,
  alertaEstoqueBaixo = true,
  larguraItem,
}: {
  produtos: Produto[];
  carregando: boolean;
  aoAdicionar: (produto: Produto) => void;
  alertaEstoqueBaixo?: boolean;
  larguraItem: number;
}) {
  const { cores } = useTema();

  if (carregando) {
    return (
      <View style={{ alignItems: "center", paddingVertical: espaco.xxl, gap: espaco.md }}>
        <Package size={44} color={cores.suaveTexto} />
        <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.md, fontWeight: "500" }}>
          Carregando produtos...
        </Text>
      </View>
    );
  }

  if (produtos.length === 0) {
    return (
      <View style={{ alignItems: "center", paddingVertical: espaco.xxl, gap: espaco.xs }}>
        <Package size={44} color={cores.suaveTexto} />
        <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.md, fontWeight: "600" }}>
          Nenhum produto encontrado
        </Text>
        <Text style={{ color: cores.suaveTexto, fontFamily: familia.principal, fontSize: fonte.sm }}>
          Ajuste a busca ou selecione outra categoria
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
      {produtos.map((produto) => {
        const semEstoque = produto.estoque <= 0;
        const estoqueBaixo =
          alertaEstoqueBaixo && (semEstoque || produto.estoqueBaixo || produto.estoque < (produto.estoqueMinimo ?? 10));

        return (
          <Pressable
            key={produto.id}
            testID={`card-product-${produto.id}`}
            onPress={() => aoAdicionar(produto)}
            style={({ pressed }) => ({
              width: larguraItem,
              minHeight: 88,
              padding: espaco.md,
              borderRadius: raio.grande,
              borderWidth: 1,
              borderColor: pressed ? cores.primaria : cores.cartaoBorda,
              backgroundColor: pressed ? cores.destaque : cores.cartao,
              justifyContent: "space-between",
              gap: espaco.sm,
            })}
          >
            <View style={{ gap: 2 }}>
              <Text
                testID={`text-product-name-${produto.id}`}
                numberOfLines={2}
                style={{
                  color: cores.texto,
                  fontFamily: familia.principal,
                  fontSize: fonte.base,
                  fontWeight: "600",
                  lineHeight: 18,
                }}
              >
                {produto.nome}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: cores.suaveTexto,
                  fontFamily: familia.mono,
                  fontSize: fonte.xs,
                }}
              >
                {produto.sku}
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espaco.xs }}>
              <Text
                testID={`text-price-${produto.id}`}
                style={{
                  color: cores.primaria,
                  fontFamily: familia.mono,
                  fontSize: fonte.md,
                  fontWeight: "700",
                }}
              >
                {moeda(produto.preco)}
              </Text>

              {estoqueBaixo ? (
                <Selo
                  testID={`badge-low-stock-${produto.id}`}
                  texto={semEstoque ? "Zerado" : `Est: ${produto.estoque}`}
                  variante={semEstoque ? "perigo" : "alerta"}
                />
              ) : (
                <Text
                  testID={`text-stock-${produto.id}`}
                  style={{
                    color: cores.suaveTexto,
                    fontFamily: familia.mono,
                    fontSize: fonte.xs,
                  }}
                >
                  {`Est: ${produto.estoque}`}
                </Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
