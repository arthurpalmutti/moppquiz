import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ModuloCard } from '@/components/ModuloCard';
import { usePaywall } from '@/components/PaywallProvider';
import { FONTE_SUBTITULO, FONTE_TITULO } from '@/src/app/_layout';
import { loadPlacas, loadQuestoes } from '@/lib/quiz';
import { calcularProntidao } from '@/lib/readiness';
import { useTheme, type Colors } from '@/lib/theme';
import {
  getErros,
  getGuiasLidos,
  getHistorico,
  getPlacasMemorizadas,
} from '@/lib/storage';
import type { Materia } from '@/types';

// Total de módulos do Guia Rápido (fixo pela especificação).
const TOTAL_GUIAS = 5;

// Matérias exibidas na Home com rótulo e gating. Só direcao_defensiva é aberta;
// as outras três são Pro (espelha Simulados e Guia).
const MATERIAS: {
  valor: Materia;
  rotulo: string;
  pro: boolean;
}[] = [
  { valor: 'legislacao', rotulo: 'Legislação de Trânsito', pro: true },
  { valor: 'direcao_defensiva', rotulo: 'Direção Defensiva', pro: false },
  {
    valor: 'produtos_perigosos',
    rotulo: 'Movimentação de Produtos Perigosos',
    pro: true,
  },
  {
    valor: 'prevencao_incendio',
    rotulo: 'Prevenção e Combate a Incêndios',
    pro: true,
  },
];

type DadosHome = {
  // Resultado da prontidão.
  prontidao: ReturnType<typeof calcularProntidao>;
  // Erros persistidos a revisar.
  erros: number;
  // Placas memorizadas / total de placas.
  placasMemorizadas: number;
  totalPlacas: number;
  // Guias lidos / total.
  guiasLidos: number;
  // Acerto por matéria em [0,1] e contagem de questões respondidas por matéria.
  porMateria: Record<Materia, { acerto: number; respondidas: number; total: number }>;
};

function estadoInicial(): DadosHome {
  const questoes = loadQuestoes();
  const placas = loadPlacas();
  const porMateria = {} as DadosHome['porMateria'];
  for (const m of MATERIAS) {
    const total = questoes.filter((q) => q.materia === m.valor).length;
    porMateria[m.valor] = { acerto: 0, respondidas: 0, total };
  }
  return {
    prontidao: calcularProntidao({
      historico: [],
      questoesCorretasUnicas: [],
      totalQuestoes: questoes.length,
      placasMemorizadas: 0,
      totalPlacas: placas.length,
      guiasLidos: 0,
    }),
    erros: 0,
    placasMemorizadas: 0,
    totalPlacas: placas.length,
    guiasLidos: 0,
    porMateria,
  };
}

// Badge de status da prontidão por faixa de corte do spec (0-39 / 40-66 / 67+).
// Observação: esses cortes diferem das faixas de lib/readiness.ts de propósito;
// aqui mapeamos SOMENTE o texto do badge pelos limiares do spec.
type BadgeProntidao = {
  rotulo: string;
  // Cores já resolvidas (texto e fundo suave) para o tema atual.
  texto: string;
  fundo: string;
};

// Devolve texto + fundo suave (~15% do semântico) a partir das cores do tema.
// Mantém os limiares 40/67 do spec inalterados.
function badgeProntidao(
  percentual: number,
  colors: Colors,
  isDark: boolean,
): BadgeProntidao {
  const alpha = isDark ? '26' : '26'; // ~15% em hex (0x26 = 38/255).
  if (percentual < 40) {
    return {
      rotulo: 'Risco alto de reprovação',
      texto: colors.danger,
      fundo: `${colors.danger}${alpha}`,
    };
  }
  if (percentual < 67) {
    return {
      rotulo: 'Abaixo do mínimo da prova',
      texto: colors.warn,
      fundo: `${colors.warn}${alpha}`,
    };
  }
  return {
    rotulo: 'No nível de aprovação',
    texto: colors.success,
    fundo: `${colors.success}${alpha}`,
  };
}

export default function InicioScreen() {
  const { isPro, abrirPaywall } = usePaywall();
  const { colors, isDark, toggleTheme } = useTheme();
  const [dados, setDados] = useState<DadosHome>(estadoInicial);

  // Recarrega tudo sempre que a tela recebe foco (após simulados/placas/guia).
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      void (async () => {
        const [historico, erros, placasMemorizadas, guiasLidos] =
          await Promise.all([
            getHistorico(),
            getErros(),
            getPlacasMemorizadas(),
            getGuiasLidos(),
          ]);
        if (!ativo) {
          return;
        }

        const questoes = loadQuestoes();
        const placas = loadPlacas();
        const porMateriaId = new Map(questoes.map((q) => [q.id, q.materia]));

        // Ids distintos acertados em algum momento + acerto por matéria.
        const corretasUnicas = new Set<string>();
        const statMateria = {} as DadosHome['porMateria'];
        for (const m of MATERIAS) {
          const total = questoes.filter((q) => q.materia === m.valor).length;
          statMateria[m.valor] = { acerto: 0, respondidas: 0, total };
        }
        const acc = {} as Record<Materia, { acertos: number; total: number }>;
        for (const m of MATERIAS) {
          acc[m.valor] = { acertos: 0, total: 0 };
        }
        for (const resultado of historico) {
          for (const r of resultado.respostas) {
            // Tolerância a histórico anterior ao remodelo v4: a matéria é
            // SEMPRE resolvida pelo banco atual (porMateriaId), nunca pela
            // matéria gravada no ResultadoSimulado — que pode carregar um slug
            // antigo ('meio_ambiente'/'primeiros_socorros'). Ids migrados
            // apontam para o novo slug automaticamente; ids que não existem
            // mais no banco retornam undefined e são ignorados. O
            // `acc[materia]` extra garante que nenhum slug fora das MATERIAS
            // atuais indexe o acumulador Record<Materia,...>.
            const materia = porMateriaId.get(r.questaoId);
            if (materia && acc[materia]) {
              acc[materia].total += 1;
              if (r.correta) {
                acc[materia].acertos += 1;
              }
            }
            if (r.correta) {
              corretasUnicas.add(r.questaoId);
            }
          }
        }
        for (const m of MATERIAS) {
          const a = acc[m.valor];
          statMateria[m.valor] = {
            acerto: a.total > 0 ? a.acertos / a.total : 0,
            respondidas: a.total,
            total: statMateria[m.valor].total,
          };
        }

        const prontidao = calcularProntidao({
          historico,
          questoesCorretasUnicas: [...corretasUnicas],
          totalQuestoes: questoes.length,
          placasMemorizadas: placasMemorizadas.length,
          totalPlacas: placas.length,
          guiasLidos: guiasLidos.length,
        });

        setDados({
          prontidao,
          erros: erros.length,
          placasMemorizadas: placasMemorizadas.length,
          totalPlacas: placas.length,
          guiasLidos: guiasLidos.length,
          porMateria: statMateria,
        });
      })();
      return () => {
        ativo = false;
      };
    }, []),
  );

  const { prontidao } = dados;
  const badge = badgeProntidao(prontidao.percentual, colors, isDark);

  const abrirRevisarErros = () => {
    if (isPro) {
      router.push('/quiz/revisao_erros');
      return;
    }
    abrirPaywall('revisao_erros');
  };

  // Paywall progressivo: toda matéria é tappável. direcao_defensiva abre as 12
  // questões; as 4 matérias Pro abrem a amostra grátis de 3 quando !isPro.
  const abrirMateria = (m: (typeof MATERIAS)[number]) => {
    router.push(`/quiz/materia?materia=${m.valor}`);
  };

  return (
    <View className="flex-1 bg-grafite">
      <ScrollView
        className="flex-1"
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        {/* HERO grafite (sempre escuro, mesmo no modo claro), integrado ao
            topo via SafeAreaView edges=['top']. */}
        <SafeAreaView edges={['top']} className="bg-grafite">
          <View className="gap-4 rounded-b-3xl bg-grafite px-5 pb-6 pt-2">
            {/* Linha superior: marca + toggle Sol/Lua. */}
            <View className="flex-row items-center justify-between">
              <Text
                style={{ fontFamily: FONTE_TITULO }}
                className="text-2xl text-white"
              >
                SIMULADO MOPP
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'Modo Dia' : 'Modo Noite'}
                onPress={toggleTheme}
                className="h-11 w-11 items-center justify-center rounded-full bg-white/10 active:opacity-70"
              >
                <Ionicons
                  name={isDark ? 'sunny' : 'moon'}
                  color="#F8FAFC"
                  size={22}
                />
              </Pressable>
            </View>

            <Text className="text-sm leading-5 text-slate-300">
              A prova do DETRAN exige 20 acertos em 30. Treine sem internet para
              não cair em pegadinha.
            </Text>

            <View className="self-start rounded-full bg-white/10 px-3 py-1">
              <Text className="text-xs font-semibold text-slate-200">
                Atualizado · Res. CONTRAN 1.020/2025
              </Text>
            </View>

            {/* Bloco "Prontidão para a prova" elevado dentro do hero. */}
            <View className="gap-3 rounded-2xl bg-white/5 p-4">
              <View className="flex-row items-end justify-between">
                <Text
                  style={{ fontFamily: FONTE_SUBTITULO }}
                  className="text-base text-white"
                >
                  Prontidão para a prova
                </Text>
                <Text
                  style={{ fontFamily: FONTE_TITULO }}
                  className="text-4xl text-white"
                >
                  {prontidao.percentual}%
                </Text>
              </View>

              <View
                className="self-start rounded-full px-3 py-1"
                style={{ backgroundColor: badge.fundo }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: badge.texto }}
                >
                  {badge.rotulo}
                </Text>
              </View>

              <View className="h-3 overflow-hidden rounded-full bg-white/15">
                <View
                  className="h-full rounded-full bg-mopp"
                  style={{ width: `${Math.max(prontidao.percentual, 2)}%` }}
                />
              </View>

              {prontidao.percentual < 67 ? (
                <Text className="text-sm leading-5 text-slate-300">
                  Você ainda não atingiu o nível seguro. Sinalização de perigo e
                  incêndio são o que mais reprova — pratique para não ir no
                  escuro.
                </Text>
              ) : null}
            </View>
          </View>
        </SafeAreaView>

        {/* Corpo da tela. */}
        <View className="gap-5 px-5 pt-5">
          {/* CTA principal: treino rápido. Laranja MOPP, minHeight 54. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Começar treino rápido (10 perguntas)"
            onPress={() => router.push('/quiz/rapido')}
            style={{ minHeight: 54, backgroundColor: colors.accent }}
            className="w-full flex-row items-center justify-center gap-2 rounded-2xl px-6 py-4 active:opacity-90"
          >
            <Ionicons name="flash" color="#FFFFFF" size={22} />
            <Text className="text-center text-lg font-bold text-white">
              Começar treino rápido (10 perguntas)
            </Text>
          </Pressable>

          {/* Cartão de erros com barra de acento vermelha à esquerda. */}
          {dados.erros > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refazer só o que errei"
              onPress={abrirRevisarErros}
              className="gap-3 rounded-2xl border border-l-4 p-5 active:opacity-80"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderLeftColor: colors.danger,
              }}
            >
              <View className="gap-1">
                <Text
                  className="text-base font-bold"
                  style={{ color: colors.text }}
                >
                  {dados.erros} pergunta{dados.erros > 1 ? 's' : ''} que você
                  errou
                </Text>
                <Text
                  className="text-sm"
                  style={{ color: colors.textSecondary }}
                >
                  Na prova, errar mais de 10 reprova. Refaça só seus erros até
                  zerar.
                </Text>
              </View>
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-bold" style={{ color: colors.accent }}>
                  Refazer só o que errei
                </Text>
                {!isPro ? (
                  <View
                    className="shrink-0 rounded-full px-3 py-1"
                    style={{ backgroundColor: `${colors.warn}26` }}
                  >
                    <Text
                      className="text-xs font-bold"
                      style={{ color: colors.warn }}
                    >
                      COMPLETO
                    </Text>
                  </View>
                ) : (
                  <Ionicons
                    name="chevron-forward"
                    color={colors.textSecondary}
                    size={22}
                  />
                )}
              </View>
            </Pressable>
          ) : (
            <View
              className="flex-row items-center gap-3 rounded-2xl border p-5"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <Ionicons
                name="checkmark-circle"
                color={colors.success}
                size={24}
              />
              <Text
                className="flex-1 text-base font-semibold"
                style={{ color: colors.text }}
              >
                Nenhum erro pendente. Faça um simulado para treinar mais.
              </Text>
            </View>
          )}

          {/* Módulos da prova: 4 ModuloCards. */}
          <View className="gap-3">
            <Text
              style={{ fontFamily: FONTE_SUBTITULO, color: colors.text }}
              className="text-xl"
            >
              Módulos da prova
            </Text>
            {MATERIAS.map((m) => {
              const stat = dados.porMateria[m.valor];
              // Tag discreta: direcao_defensiva livre ('Grátis'); as 4 matérias
              // Pro mostram 'amostra de 3' quando !isPro; sem tag quando isPro.
              const tag = isPro
                ? undefined
                : m.pro
                  ? '3 grátis'
                  : 'Grátis';
              return (
                <ModuloCard
                  key={m.valor}
                  materia={m.valor}
                  titulo={m.rotulo}
                  subtitulo="Toque para treinar"
                  percentual={stat.acerto * 100}
                  respondidas={stat.respondidas}
                  total={stat.total}
                  tag={tag}
                  onPress={() => abrirMateria(m)}
                />
              );
            })}
          </View>

          {/* Atalhos em 2 colunas: Sinalização e Guia Rápido. */}
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sinalização"
              onPress={() => router.push('/placas')}
              className="min-h-[56px] flex-1 gap-1 rounded-2xl border p-4 active:opacity-80"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <Ionicons name="warning" color={colors.accent} size={24} />
              <Text
                className="text-base font-bold"
                style={{ color: colors.text }}
              >
                Sinalização
              </Text>
              <Text className="text-sm" style={{ color: colors.textSecondary }}>
                {dados.placasMemorizadas}/{dados.totalPlacas} dominados
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Guia Rápido"
              onPress={() => router.push('/guia')}
              className="min-h-[56px] flex-1 gap-1 rounded-2xl border p-4 active:opacity-80"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <Ionicons name="book" color={colors.accent} size={24} />
              <Text
                className="text-base font-bold"
                style={{ color: colors.text }}
              >
                Guia Rápido
              </Text>
              <Text className="text-sm" style={{ color: colors.textSecondary }}>
                {dados.guiasLidos}/{TOTAL_GUIAS} lidos
              </Text>
            </Pressable>
          </View>

          {/* Banner Acesso Completo discreto quando !isPro. */}
          {!isPro ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Liberar acesso completo"
              onPress={() => abrirPaywall('default')}
              className="flex-row items-center gap-3 rounded-2xl border p-4 active:opacity-80"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <Ionicons name="lock-open" color={colors.accent} size={22} />
              <Text
                className="flex-1 text-sm font-semibold"
                style={{ color: colors.text }}
              >
                Não vá para a prova no escuro — Acesso Completo por R$ 19,90
                (pagamento único · aceita PIX)
              </Text>
              <Ionicons
                name="chevron-forward"
                color={colors.textSecondary}
                size={20}
              />
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
