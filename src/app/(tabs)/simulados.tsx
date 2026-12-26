import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import type { PaywallContext } from '@/components/PaywallProvider';
import { contarQuestoesRapido, loadQuestoes } from '@/lib/quiz';
import { getFullExamsUsed } from '@/lib/storage';
import type { Materia } from '@/types';

// Rótulos em pt-BR das cinco matérias e o contexto de paywall de cada uma.
// Gating de matéria: SOMENTE direcao_defensiva é aberta (pro: false). As outras
// quatro são Pro, espelhando o Guia Rápido (FEAT-003) e a nota de contexto v2.
const MATERIAS: {
  valor: Materia;
  rotulo: string;
  pro: boolean;
  // Contexto passado a abrirPaywall quando a matéria está bloqueada.
  contextoPaywall: PaywallContext;
}[] = [
  { valor: 'legislacao', rotulo: 'Legislação', pro: true, contextoPaywall: 'materia' },
  {
    valor: 'direcao_defensiva',
    rotulo: 'Direção Defensiva',
    pro: false,
    contextoPaywall: 'materia',
  },
  {
    valor: 'primeiros_socorros',
    rotulo: 'Primeiros Socorros',
    pro: true,
    contextoPaywall: 'materia',
  },
  {
    valor: 'meio_ambiente',
    rotulo: 'Meio Ambiente',
    pro: true,
    contextoPaywall: 'materia',
  },
  {
    valor: 'produtos_perigosos',
    rotulo: 'Produtos Perigosos',
    pro: true,
    contextoPaywall: 'produtos_perigosos',
  },
];

type CartaoModo = {
  titulo: string;
  descricao: string;
  icone: ComponentProps<typeof Ionicons>['name'];
};

function SeloPro() {
  return (
    <View className="rounded-full bg-brand-light px-3 py-1">
      <Text className="text-xs font-bold text-white">PRO</Text>
    </View>
  );
}

// Tag discreta "3 grátis" exibida nas 4 matérias Pro para o usuário gratuito:
// sinaliza a amostra de degustação sem bloquear o acesso.
function TagAmostra() {
  return (
    <View className="rounded-full bg-success/10 px-3 py-1">
      <Text className="text-xs font-bold text-success">3 grátis</Text>
    </View>
  );
}

export default function SimuladosScreen() {
  const { abrirPaywall, isPro } = usePaywall();

  // Quantidade real do Rápido para este usuário (acervo gratuito quando !isPro).
  const qtdRapido = contarQuestoesRapido(loadQuestoes(), isPro);

  // Se a prova completa gratuita já foi usada (usuário sem Pro). Relido a cada
  // foco para refletir o estado logo após finalizar uma prova completa.
  const [completoGratisUsado, setCompletoGratisUsado] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      void getFullExamsUsed().then((usados) => {
        if (ativo) {
          setCompletoGratisUsado(usados >= 1);
        }
      });
      return () => {
        ativo = false;
      };
    }, []),
  );

  const rapido: CartaoModo = {
    titulo: 'Simulado Rápido',
    descricao: `${qtdRapido} questões para treinar em poucos minutos.`,
    icone: 'flash',
  };
  // Descrição da Prova Completa: Pro vê a oferta plena; usuário gratuito vê a
  // 1ª prova completa grátis enquanto não a usou e, uma vez gasta, uma mensagem
  // que não convida mais a uma tentativa gratuita (o toque abre o paywall).
  const completo: CartaoModo = {
    titulo: 'Prova Completa',
    descricao: isPro
      ? 'Simule a prova oficial com todas as matérias.'
      : completoGratisUsado
        ? 'Prova completa do banco inteiro. Libere o acesso para refazer.'
        : '1ª prova completa grátis do banco inteiro.',
    icone: 'document-text',
  };

  // Rápido é sempre liberado (usa o acervo gratuito quando !isPro).
  const abrirRapido = () => {
    router.push('/quiz/rapido');
  };

  // Prova Completa: Pro navega direto. Gratuito tem a PRIMEIRA prova completa
  // liberada; a partir da segunda (contador já incrementado na sessão), o toque
  // abre o paywall 'prova_completa'. O incremento do contador acontece no início
  // da sessão em quiz/[id].tsx, não aqui.
  const abrirCompleto = async () => {
    if (isPro) {
      router.push('/quiz/completo');
      return;
    }
    const usados = await getFullExamsUsed();
    if (usados >= 1) {
      abrirPaywall('prova_completa');
      return;
    }
    router.push('/quiz/completo');
  };

  // Matéria: toda matéria é tappável (paywall progressivo). direcao_defensiva
  // abre as 12 questões; as 4 matérias Pro abrem a amostra grátis de 3 questões
  // quando !isPro, e o convite de conversão aparece no resultado.
  const abrirMateria = (materia: (typeof MATERIAS)[number]) => {
    router.push(`/quiz/materia?materia=${materia.valor}`);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-6 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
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
              Experimente uma amostra grátis de cada matéria. Libere o acesso
              completo para treinar todas as questões comentadas.
            </Text>
          </View>
        ) : null}

        <View className="gap-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={rapido.titulo}
            onPress={abrirRapido}
            className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 border-surface-border bg-surface p-5 active:bg-surface-muted"
          >
            <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
              <Ionicons name={rapido.icone} color="#FFFFFF" size={24} />
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-lg font-bold text-ink">
                {rapido.titulo}
              </Text>
              <Text className="text-sm text-ink-muted">
                {rapido.descricao}
              </Text>
            </View>
            <Ionicons name="chevron-forward" color="#475569" size={22} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={completo.titulo}
            onPress={() => {
              void abrirCompleto();
            }}
            className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 border-surface-border bg-surface p-5 active:bg-surface-muted"
          >
            <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
              <Ionicons name={completo.icone} color="#FFFFFF" size={24} />
            </View>
            <View className="flex-1 gap-1">
              <View className="flex-row items-center gap-2">
                <Text className="text-lg font-bold text-ink">
                  {completo.titulo}
                </Text>
                {!isPro ? <SeloPro /> : null}
              </View>
              <Text className="text-sm text-ink-muted">
                {completo.descricao}
              </Text>
            </View>
            <Ionicons name="chevron-forward" color="#475569" size={22} />
          </Pressable>
        </View>

        <View className="gap-3">
          <Text className="text-xl font-bold text-ink">Por Matéria</Text>
          {MATERIAS.map((materia) => (
            <Pressable
              key={materia.valor}
              accessibilityRole="button"
              accessibilityLabel={materia.rotulo}
              onPress={() => abrirMateria(materia)}
              className="min-h-[56px] flex-row items-center justify-between rounded-2xl border-2 border-surface-border bg-surface px-5 py-4 active:bg-surface-muted"
            >
              <Text className="text-base font-semibold text-ink">
                {materia.rotulo}
              </Text>
              <View className="flex-row items-center gap-2">
                {materia.pro && !isPro ? <TagAmostra /> : null}
                <Ionicons name="chevron-forward" color="#475569" size={22} />
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
