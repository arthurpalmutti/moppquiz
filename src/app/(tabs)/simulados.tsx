import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { contarQuestoesRapido, loadQuestoes } from '@/lib/quiz';
import type { Materia } from '@/types';

type CartaoModo = {
  titulo: string;
  descricao: string;
  icone: ComponentProps<typeof Ionicons>['name'];
  rota: string;
  // Conteúdo exclusivo da versão Pro (gating de freemium).
  pro: boolean;
};

// Rótulos em pt-BR das cinco matérias do MOPP.
const MATERIAS: { valor: Materia; rotulo: string; pro: boolean }[] = [
  { valor: 'legislacao', rotulo: 'Legislação', pro: false },
  { valor: 'direcao_defensiva', rotulo: 'Direção Defensiva', pro: false },
  { valor: 'primeiros_socorros', rotulo: 'Primeiros Socorros', pro: true },
  { valor: 'meio_ambiente', rotulo: 'Meio Ambiente', pro: true },
  { valor: 'produtos_perigosos', rotulo: 'Produtos Perigosos', pro: true },
];

// Monta os modos; a descrição do Rápido mostra a quantidade real de questões
// que o usuário vai receber (depende do acesso Pro) para não prometer mais do
// que a sessão terá.
function montarModos(qtdRapido: number): CartaoModo[] {
  return [
    {
      titulo: 'Simulado Rápido',
      descricao: `${qtdRapido} questões para treinar em poucos minutos.`,
      icone: 'flash',
      rota: '/quiz/rapido',
      pro: false,
    },
    {
      titulo: 'Prova Completa',
      descricao: 'Simule a prova oficial com todas as questões.',
      icone: 'document-text',
      rota: '/quiz/completo',
      pro: true,
    },
  ];
}

function SeloPro() {
  return (
    <View className="rounded-full bg-brand-light px-3 py-1">
      <Text className="text-xs font-bold text-white">PRO</Text>
    </View>
  );
}

export default function SimuladosScreen() {
  const { abrirPaywall, isPro } = usePaywall();

  // Quantidade real do Rápido para este usuário (acervo gratuito quando !isPro).
  const qtdRapido = contarQuestoesRapido(loadQuestoes(), isPro);
  const modos = montarModos(qtdRapido);

  // Gating real: itens Pro só navegam quando o usuário é Pro; caso contrário,
  // abrem o paywall.
  const abrir = (rota: string, pro: boolean) => {
    if (pro && !isPro) {
      abrirPaywall();
      return;
    }
    router.push(rota as never);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-6 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink">Simulados</Text>
          <Text className="text-base text-ink-muted">
            Escolha um modo para começar a treinar.
          </Text>
        </View>

        {!isPro ? (
          <View className="flex-row items-center gap-3 rounded-2xl bg-surface-muted p-4">
            <Ionicons name="star-outline" color="#1D4ED8" size={22} />
            <Text className="flex-1 text-sm text-ink-muted">
              Na versão gratuita você treina com as questões livres. Assine o
              Pro para liberar todas as questões e matérias.
            </Text>
          </View>
        ) : null}

        <View className="gap-4">
          {modos.map((modo) => (
            <Pressable
              key={modo.rota}
              accessibilityRole="button"
              accessibilityLabel={modo.titulo}
              onPress={() => abrir(modo.rota, modo.pro)}
              className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 border-surface-border bg-surface p-5 active:bg-surface-muted"
            >
              <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
                <Ionicons name={modo.icone} color="#FFFFFF" size={24} />
              </View>
              <View className="flex-1 gap-1">
                <View className="flex-row items-center gap-2">
                  <Text className="text-lg font-bold text-ink">
                    {modo.titulo}
                  </Text>
                  {modo.pro ? <SeloPro /> : null}
                </View>
                <Text className="text-sm text-ink-muted">{modo.descricao}</Text>
              </View>
              <Ionicons name="chevron-forward" color="#475569" size={22} />
            </Pressable>
          ))}
        </View>

        <View className="gap-3">
          <Text className="text-xl font-bold text-ink">Por Matéria</Text>
          {MATERIAS.map((materia) => (
            <Pressable
              key={materia.valor}
              accessibilityRole="button"
              accessibilityLabel={materia.rotulo}
              onPress={() =>
                abrir(`/quiz/materia?materia=${materia.valor}`, materia.pro)
              }
              className="min-h-[56px] flex-row items-center justify-between rounded-2xl border-2 border-surface-border bg-surface px-5 py-4 active:bg-surface-muted"
            >
              <Text className="text-base font-semibold text-ink">
                {materia.rotulo}
              </Text>
              <View className="flex-row items-center gap-2">
                {materia.pro ? <SeloPro /> : null}
                <Ionicons name="chevron-forward" color="#475569" size={22} />
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
