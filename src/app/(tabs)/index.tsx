import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { loadPlacas, loadQuestoes } from '@/lib/quiz';
import { calcularProntidao } from '@/lib/readiness';
import type { FaixaProntidao } from '@/lib/readiness';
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

// Cor da barra de prontidão por faixa.
const COR_BARRA: Record<FaixaProntidao, string> = {
  baixa: 'bg-brand-light',
  media: 'bg-amber-500',
  alta: 'bg-success',
};

export default function InicioScreen() {
  const { isPro, abrirPaywall } = usePaywall();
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
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-3xl font-bold text-ink">Simulado MOPP</Text>
          <Text className="text-base text-ink-muted">
            Seu preparo para a prova, rápido e 100% offline. Meta: 20 de 30
            acertos (67%); mire 70%+.
          </Text>
          <View className="mt-1 self-start rounded-full bg-surface-muted px-3 py-1">
            <Text className="text-xs font-semibold text-ink-muted">
              Atualizado · Res. CONTRAN 1.020/2025
            </Text>
          </View>
        </View>

        {/* (1) Cartão de Prontidão. */}
        <View className="gap-3 rounded-2xl bg-surface-muted p-5">
          <View className="flex-row items-end justify-between">
            <Text className="text-base font-bold text-ink">
              Prontidão para a prova
            </Text>
            <Text className="text-3xl font-bold text-ink">
              {prontidao.percentual}%
            </Text>
          </View>
          <View className="h-3 overflow-hidden rounded-full bg-surface-border">
            <View
              className={`h-full rounded-full ${COR_BARRA[prontidao.faixa]}`}
              style={{ width: `${Math.max(prontidao.percentual, 2)}%` }}
            />
          </View>
          <Text className="text-sm text-ink-muted">
            {prontidao.proximoPasso}
          </Text>
        </View>

        {/* (2) CTA principal: Simulado Rápido. */}
        <PrimaryButton
          rotulo="Iniciar Simulado Rápido (10 questões)"
          icone={<Ionicons name="flash" color="#FFFFFF" size={22} />}
          onPress={() => router.push('/quiz/rapido')}
        />

        {/* (3) Cartão Revisar Erros. */}
        {dados.erros > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Treinar só meus erros"
            onPress={abrirRevisarErros}
            className="min-h-[56px] gap-3 rounded-2xl border-2 border-danger bg-danger/10 p-5 active:opacity-80"
          >
            <View className="flex-row items-center gap-3">
              <Ionicons name="alert-circle" color="#DC2626" size={24} />
              <Text className="flex-1 text-base font-bold text-danger">
                Você tem {dados.erros} erro{dados.erros > 1 ? 's' : ''} para
                revisar
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-ink">
                Treinar só meus erros
              </Text>
              {!isPro ? (
                <View className="rounded-full bg-brand-light px-3 py-1">
                  <Text className="text-xs font-bold text-white">PRO</Text>
                </View>
              ) : (
                <Ionicons name="chevron-forward" color="#475569" size={22} />
              )}
            </View>
          </Pressable>
        ) : (
          <View className="flex-row items-center gap-3 rounded-2xl border-2 border-success/40 bg-success/10 p-5">
            <Ionicons name="checkmark-circle" color="#16A34A" size={24} />
            <Text className="flex-1 text-base font-semibold text-ink">
              Nenhum erro pendente. Faça um simulado para treinar mais.
            </Text>
          </View>
        )}

        {/* (4) Matérias com mini-progresso. */}
        <View className="gap-3">
          <Text className="text-xl font-bold text-ink">Matérias</Text>
          {MATERIAS.map((m) => {
            const stat = dados.porMateria[m.valor];
            // Amostra: as 4 matérias Pro mostram a tag "3 grátis" para o
            // usuário gratuito (sem bloqueio). direcao_defensiva fica livre.
            const mostraAmostra = m.pro && !isPro;
            const pct = Math.round(stat.acerto * 100);
            return (
              <Pressable
                key={m.valor}
                accessibilityRole="button"
                accessibilityLabel={m.rotulo}
                onPress={() => abrirMateria(m)}
                className="min-h-[56px] gap-2 rounded-2xl border-2 border-surface-border bg-surface px-5 py-4 active:bg-surface-muted"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-semibold text-ink">
                    {m.rotulo}
                  </Text>
                  <View className="flex-row items-center gap-2">
                    {mostraAmostra ? (
                      <View className="rounded-full bg-success/10 px-3 py-1">
                        <Text className="text-xs font-bold text-success">
                          3 grátis
                        </Text>
                      </View>
                    ) : null}
                    <Text className="text-sm text-ink-muted">
                      {stat.respondidas > 0 ? `${pct}%` : '—'} ·{' '}
                      {stat.total} questões
                    </Text>
                  </View>
                </View>
                <View className="h-2 overflow-hidden rounded-full bg-surface-border">
                  <View
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* (5) Atalhos em 2 colunas: Placas e Guia. */}
        <View className="flex-row gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Placas ONU"
            onPress={() => router.push('/placas')}
            className="min-h-[56px] flex-1 gap-1 rounded-2xl border-2 border-surface-border bg-surface p-4 active:bg-surface-muted"
          >
            <Ionicons name="warning" color="#1D4ED8" size={24} />
            <Text className="text-base font-bold text-ink">Placas ONU</Text>
            <Text className="text-sm text-ink-muted">
              {dados.placasMemorizadas}/{dados.totalPlacas} memorizadas
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Guia Rápido"
            onPress={() => router.push('/guia')}
            className="min-h-[56px] flex-1 gap-1 rounded-2xl border-2 border-surface-border bg-surface p-4 active:bg-surface-muted"
          >
            <Ionicons name="book" color="#1D4ED8" size={24} />
            <Text className="text-base font-bold text-ink">Guia Rápido</Text>
            <Text className="text-sm text-ink-muted">
              {dados.guiasLidos}/{TOTAL_GUIAS} lidos
            </Text>
          </Pressable>
        </View>

        {/* (6) Banner PRO discreto quando !isPro. */}
        {!isPro ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Liberar acesso completo"
            onPress={() => abrirPaywall('default')}
            className="flex-row items-center gap-3 rounded-2xl bg-surface-muted p-4 active:opacity-80"
          >
            <Ionicons name="star" color="#1D4ED8" size={22} />
            <Text className="flex-1 text-sm font-semibold text-ink">
              Libere tudo no MOPP Completo — R$ 29,90 (pagamento único, sem
              mensalidade)
            </Text>
            <Ionicons name="chevron-forward" color="#475569" size={20} />
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
