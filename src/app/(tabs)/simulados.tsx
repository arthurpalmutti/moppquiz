import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import type { ComponentProps } from 'react';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ModuloCard } from '@/components/ModuloCard';
import { usePaywall } from '@/components/PaywallProvider';
import type { PaywallContext } from '@/components/PaywallProvider';
import {
  contarQuestoesRapido,
  loadQuestoes,
  tamanhoAmostraMateria,
} from '@/lib/quiz';
import { coberturaPorMateria } from '@/lib/readiness';
import type { CoberturaModulo } from '@/lib/readiness';
import { useTheme } from '@/lib/theme';
import { getFullExamsUsed, getHistorico } from '@/lib/storage';
import type { Materia } from '@/types';

// Rótulos em pt-BR dos 4 módulos oficiais e o contexto de paywall de cada um.
// Gating de matéria: SOMENTE direcao_defensiva é aberta (pro: false). As outras
// quatro são Pro, espelhando o Guia Rápido (FEAT-003) e a nota de contexto v2.
const MATERIAS: {
  valor: Materia;
  rotulo: string;
  pro: boolean;
  // Contexto passado a abrirPaywall quando a matéria está bloqueada.
  contextoPaywall: PaywallContext;
}[] = [
  {
    valor: 'legislacao',
    rotulo: 'Legislação de Trânsito',
    pro: true,
    contextoPaywall: 'materia',
  },
  {
    valor: 'direcao_defensiva',
    rotulo: 'Direção Defensiva',
    pro: false,
    contextoPaywall: 'materia',
  },
  {
    valor: 'produtos_perigosos',
    rotulo: 'Movimentação de Produtos Perigosos',
    pro: true,
    contextoPaywall: 'produtos_perigosos',
  },
  {
    valor: 'prevencao_incendio',
    rotulo: 'Prevenção e Combate a Incêndios',
    pro: true,
    contextoPaywall: 'materia',
  },
];

const MATERIAS_SLUGS = MATERIAS.map((m) => m.valor);

type CartaoModo = {
  titulo: string;
  descricao: string;
  icone: ComponentProps<typeof Ionicons>['name'];
};

// Selo discreto 'COMPLETO' (nunca 'PRO') exibido no cartão Prova Completa
// para o usuário gratuito. A varredura completa PRO->COMPLETO é a FEAT-003.
// Lê o tema diretamente para acompanhar o toggle (sempre sob ThemeProvider).
function SeloCompleto() {
  const { colors } = useTheme();
  return (
    <View
      className="rounded-full px-3 py-1"
      style={{ backgroundColor: `${colors.warn}26` }}
    >
      <Text className="text-xs font-bold" style={{ color: colors.warn }}>
        COMPLETO
      </Text>
    </View>
  );
}

export default function SimuladosScreen() {
  const { abrirPaywall, isPro } = usePaywall();
  const { colors } = useTheme();
  const corChevron = colors.textSecondary;

  // Quantidade real do Rápido para este usuário (acervo gratuito quando !isPro).
  const qtdRapido = contarQuestoesRapido(loadQuestoes(), isPro);

  // Cobertura real por matéria (dominadas / total do módulo no banco COMPLETO)
  // para popular os ModuloCards. loadQuestoes() nunca filtra por isFree/isPro,
  // então o denominador é sempre o total real do módulo, independente de isPro.
  const [porMateria, setPorMateria] = useState<
    Record<Materia, CoberturaModulo>
  >(() => coberturaPorMateria([], loadQuestoes(), MATERIAS_SLUGS));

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
      // Recarrega a cobertura por matéria a cada foco (após um simulado).
      void getHistorico().then((historico) => {
        if (ativo) {
          setPorMateria(
            coberturaPorMateria(historico, loadQuestoes(), MATERIAS_SLUGS),
          );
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
    <SafeAreaView
      edges={['top']}
      className="flex-1"
      style={{ backgroundColor: colors.bg }}
    >
      <ScrollView
        className="flex-1"
        style={{ backgroundColor: colors.bg }}
        contentContainerClassName="gap-6 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text
            className="text-2xl font-bold"
            style={{ color: colors.text }}
          >
            Simulados
          </Text>
          <Text className="text-base" style={{ color: colors.textSecondary }}>
            Escolha um modo para começar a treinar.
          </Text>
        </View>

        {!isPro ? (
          <View
            className="flex-row items-center gap-3 rounded-2xl border p-4"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <Ionicons name="star-outline" color={colors.accent} size={22} />
            <Text
              className="flex-1 text-sm"
              style={{ color: colors.textSecondary }}
            >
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
            className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border p-5 active:opacity-80"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <View
              className="h-12 w-12 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.accent }}
            >
              <Ionicons name={rapido.icone} color="#FFFFFF" size={24} />
            </View>
            <View className="flex-1 gap-1">
              <Text
                className="text-lg font-bold"
                style={{ color: colors.text }}
              >
                {rapido.titulo}
              </Text>
              <Text className="text-sm" style={{ color: colors.textSecondary }}>
                {rapido.descricao}
              </Text>
            </View>
            <Ionicons name="chevron-forward" color={corChevron} size={22} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={completo.titulo}
            onPress={() => {
              void abrirCompleto();
            }}
            className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border p-5 active:opacity-80"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <View
              className="h-12 w-12 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.accent }}
            >
              <Ionicons name={completo.icone} color="#FFFFFF" size={24} />
            </View>
            <View className="flex-1 gap-1">
              <View className="flex-row items-center gap-2">
                <Text
                  className="text-lg font-bold"
                  style={{ color: colors.text }}
                >
                  {completo.titulo}
                </Text>
                {!isPro ? <SeloCompleto /> : null}
              </View>
              <Text className="text-sm" style={{ color: colors.textSecondary }}>
                {completo.descricao}
              </Text>
            </View>
            <Ionicons name="chevron-forward" color={corChevron} size={22} />
          </Pressable>
        </View>

        <View className="gap-3">
          <Text className="text-xl font-bold" style={{ color: colors.text }}>
            Por Matéria
          </Text>
          {MATERIAS.map((materia) => {
            // Tag discreta por matéria quando !isPro (sem tag quando isPro):
            //  - 3 matérias Pro: amostra fixa de 3 ('3 grátis');
            //  - direcao_defensiva (v6: 12 grátis + 48 Pro): quantidade de
            //    questões isFree da matéria, derivada do banco ('12 grátis').
            const tag = isPro
              ? undefined
              : materia.pro
                ? '3 grátis'
                : `${tamanhoAmostraMateria(materia.valor, loadQuestoes())} grátis`;
            const cobertura = porMateria[materia.valor];
            return (
              <ModuloCard
                key={materia.valor}
                materia={materia.valor}
                titulo={materia.rotulo}
                subtitulo="Toque para treinar"
                dominadas={cobertura.dominadas}
                total={cobertura.total}
                tag={tag}
                onPress={() => abrirMateria(materia)}
              />
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
