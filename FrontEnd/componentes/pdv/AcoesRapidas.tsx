import { Cpu, FilePlus2, PackagePlus, Wrench } from "lucide-react-native";
import { ScrollView, Pressable, Text, View } from "react-native";

import { useTema } from "../../tema/TemaProvider";
import { espaco, familia, fonte, raio } from "../../tema/tokens";

export function AcoesRapidas({
  aoFocarProduto,
  aoAbrirServico,
  aoFiltrarPeca,
  aoAbrirOs,
}: {
  aoFocarProduto: () => void;
  aoAbrirServico: () => void;
  aoFiltrarPeca: () => void;
  aoAbrirOs: () => void;
}) {
  const { cores } = useTema();

  const acoes = [
    {
      key: "produto",
      rotulo: "+ Produto",
      icone: <PackagePlus size={16} color={cores.primaria} />,
      onPress: aoFocarProduto,
      testID: "quick-action-product",
    },
    {
      key: "servico",
      rotulo: "+ Serviço",
      icone: <Wrench size={16} color={cores.texto} />,
      onPress: aoAbrirServico,
      testID: "quick-action-service",
    },
    {
      key: "peca",
      rotulo: "+ Peça",
      icone: <Cpu size={16} color={cores.texto} />,
      onPress: aoFiltrarPeca,
      testID: "quick-action-part",
    },
    {
      key: "os",
      rotulo: "Abrir OS",
      icone: <FilePlus2 size={16} color={cores.texto} />,
      onPress: aoAbrirOs,
      testID: "quick-action-open-os",
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: espaco.sm, paddingVertical: 2 }}
    >
      {acoes.map((acao) => (
        <Pressable
          key={acao.key}
          testID={acao.testID}
          onPress={acao.onPress}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: espaco.xs,
            minHeight: 42,
            paddingHorizontal: espaco.md,
            borderRadius: raio.medio,
            borderWidth: 1,
            borderColor: acao.key === "produto" ? cores.primaria : cores.borda,
            backgroundColor: acao.key === "produto" ? cores.destaque : cores.cartao,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          {acao.icone}
          <Text
            style={{
              color: acao.key === "produto" ? cores.destaqueTexto : cores.texto,
              fontFamily: familia.principal,
              fontSize: fonte.sm,
              fontWeight: "700",
            }}
          >
            {acao.rotulo}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
