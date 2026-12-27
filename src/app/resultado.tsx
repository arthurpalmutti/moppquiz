import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { QuestaoVisualCard } from '@/components/QuestaoVisualCard';
import type { ShareCardRef } from '@/components/share/types';
import { StatusAprovadoCard } from '@/components/share/StatusAprovadoCard';
import { usePaywall } from '@/components/PaywallProvider';
import {
  aprovadoNoSimulado,
  loadQuestoes,
  tamanhoAmostraMateria,
} from '@/lib/quiz';
import { useCompartilharImagem } from '@/lib/share';
import { getHistorico } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import type {
  Materia,
  ModoSimulado,
  Questao,
  ResultadoSimulado,
} from '@/types';

// Letras indicadoras das alternativas.
const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];

// Rótulos em pt-BR por matéria, para o cartão contextual da amostra.
const ROTULO_MATERIA: Record<Materia, string> = {
  legislacao: 'Legislação',
  direcao_defensiva: 'Direção Defensiva',
  produtos_perigosos: 'Produtos Perigosos',
  prevencao_incendio: 'Prevenção e Incêndios',
};

// Critério de aprovação (20 de 30 ~67%) vem do helper puro aprovadoNoSimulado.
const DICA_APROVACAO =
  'Aprovação oficial: 20 de 30 acertos (67%). Busque 70%+ para ir tranquilo.';

// Rótulo do modo para o card "Postar no Status". Em 'materia' o nome do módulo
// é usado (via ROTULO_MATERIA); nos demais, um nome fixo do modo.
const ROTULO_MODO: Record<Exclude<ModoSimulado, 'materia'>, string> = {
  rapido: 'Simulado Rápido',
  completo: 'Prova Completa',
  revisao_erros: 'Revisão de Erros',
};

function rotuloDoModo(modo: ModoSimulado, materia?: Materia): string {
  if (modo === 'materia' && materia) {
    return ROTULO_MATERIA[materia];
  }
  return ROTULO_MODO[modo as Exclude<ModoSimulado, 'materia'>] ?? 'Simulado MOPP';
}

export default function ResultadoScreen() {
  const { id, amostraMateria } = useLocalSearchParams<{
    id: string;
    amostraMateria?: string;
  }>();
  const { abrirPaywall, isPro } = usePaywall();
  const { colors } = useTheme();
  const [carregando, setCarregando] = useState(true);
  const [resultado, setResultado] = useState<ResultadoSimulado | null>(null);
  // Quantidade total de simulados no histórico (inclui o recém-concluído, que
  // já foi persistido antes da navegação). Alimenta a condição do nudge §3.3.
  const [historicoTotal, setHistoricoTotal] = useState(0);
  // Lista de questões erradas começa recolhida para não empurrar as ações.
  const [listaAberta, setListaAberta] = useState(false);

  // Compartilhamento do card de aprovação (Status). Alvo de captura fora da tela.
  const statusRef = useRef<ShareCardRef>(null);
  const { compartilhando, compartilhar } = useCompartilharImagem();

  // Mapa de questões por id para montar a revisão com enunciado e explicação.
  const questoesPorId = useMemo(() => {
    const mapa = new Map<string, Questao>();
    for (const q of loadQuestoes()) {
      mapa.set(q.id, q);
    }
    return mapa;
  }, []);

  useEffect(() => {
    let ativo = true;
    void (async () => {
      const historico = await getHistorico();
      const encontrado = historico.find((r) => r.id === id) ?? null;
      if (ativo) {
        setResultado(encontrado);
        setHistoricoTotal(historico.length);
        setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [id]);

  // Erros DESTA sessão: derivados das respostas (correta === false), sem
  // depender da lista persistida de erros (que a revisao_erros consome).
  const errosSessao = useMemo(
    () => resultado?.respostas.filter((r) => !r.correta) ?? [],
    [resultado],
  );

  if (carregando) {
    return (
      <SafeAreaView
        edges={['bottom']}
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.bg }}
      >
        <ActivityIndicator size="large" color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!resultado) {
    return (
      <SafeAreaView
        edges={['bottom']}
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: colors.bg }}
      >
        <Text
          className="text-center text-lg"
          style={{ color: colors.textSecondary }}
        >
          Não foi possível carregar o resultado.
        </Text>
        <View className="mt-6 w-full">
          <PrimaryButton rotulo="Início" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    );
  }

  const percentual =
    resultado.total > 0
      ? Math.round((resultado.acertos / resultado.total) * 100)
      : 0;
  const aprovado = aprovadoNoSimulado(resultado.acertos, resultado.total);
  const qtdErros = errosSessao.length;

  // Amostra grátis de matéria: a sessão foi uma degustação parcial de uma
  // matéria com conteúdo Pro, para o usuário gratuito. Mostra um cartão
  // contextual de conversão específico, em vez do cartão genérico.
  const materiaAmostra =
    !isPro && amostraMateria && amostraMateria in ROTULO_MATERIA
      ? (amostraMateria as Materia)
      : null;

  // Total real de questões da matéria no banco, derivado dinamicamente para que
  // a cópia "(X de N)" acompanhe a expansão do banco sem edição manual.
  const totalDaMateria = materiaAmostra
    ? loadQuestoes().filter((q) => q.materia === materiaAmostra).length
    : 0;

  // Tamanho da amostra testada, por matéria: 3 para as 3 matérias Pro; a
  // contagem de questões isFree (12) para direcao_defensiva. Dinâmico, para a
  // cópia ficar correta mesmo se o banco mudar.
  const tamanhoAmostra = materiaAmostra
    ? tamanhoAmostraMateria(materiaAmostra, loadQuestoes())
    : 0;

  // §3.3 — Nudge anti-repetição no Treino Rápido. Números derivados do banco:
  // totalFree = questões isFree (28); totalPagas = restante (222). Dinâmicos
  // para acompanhar a expansão do banco sem edição manual.
  const totalQuestoes = loadQuestoes().length;
  const totalFree = loadQuestoes().filter((q) => q.isFree).length;
  const totalPagas = totalQuestoes - totalFree;

  // Exibe o nudge slim só quando o usuário gratuito acabou um Treino Rápido e
  // já tem pelo menos 2 simulados no histórico (contando o recém-concluído,
  // que é persistido antes da navegação para cá).
  const mostrarNudgeRapido =
    !isPro && resultado.modo === 'rapido' && historicoTotal >= 2;

  return (
    <SafeAreaView
      edges={['bottom']}
      className="flex-1"
      style={{ backgroundColor: colors.bg }}
    >
      <ScrollView
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 24 }}
      >
        {/* Placar + badge do critério oficial (20 de 30 ~67%). */}
        <View
          className="items-center gap-2 rounded-2xl p-6"
          style={{
            backgroundColor: aprovado ? colors.success : colors.danger,
          }}
        >
          <Text className="text-5xl font-bold text-white">{percentual}%</Text>
          <Text className="text-base text-white">
            {resultado.acertos} de {resultado.total} acertos
          </Text>
          {/* Badge da seção 5.3: verde (aprovado) x âmbar/vermelho (reprovado). */}
          <View className="mt-2 rounded-full bg-white/20 px-4 py-1">
            <Text className="text-sm font-bold uppercase tracking-wide text-white">
              {aprovado ? 'No nível de aprovação!' : 'Abaixo do mínimo da prova'}
            </Text>
          </View>
          <Text className="mt-1 text-center text-base leading-6 text-white">
            {aprovado
              ? 'Bom resultado! Continue treinando os 4 módulos e a sinalização ONU para ir seguro no dia da prova.'
              : `Cuidado: a prova do DETRAN enche disso aqui de pegadinha. Você errou ${qtdErros} ${
                  qtdErros === 1 ? 'questão' : 'questões'
                } — revise seus erros para não reprovar.`}
          </Text>
        </View>

        {/* Dica do critério oficial de aprovação. */}
        <View
          className="rounded-2xl border px-4 py-3"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <Text
            className="text-sm leading-5"
            style={{ color: colors.textSecondary }}
          >
            {DICA_APROVACAO}
          </Text>
        </View>

        {/* Postar no Status: só quando aprovado. Compartilha o StatusAprovadoCard. */}
        {aprovado ? (
          <PrimaryButton
            rotulo={compartilhando ? 'Gerando imagem…' : 'Postar no Status'}
            icone={
              compartilhando ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="share-social" color="#FFFFFF" size={22} />
              )
            }
            desabilitado={compartilhando}
            onPress={() =>
              compartilhar(statusRef, { dialogTitle: 'Postar no Status' })
            }
          />
        ) : null}

        {/* Cartão contextual da amostra grátis de matéria: tem prioridade sobre
            o cartão genérico (não empilha dois cartões de conversão). */}
        {materiaAmostra ? (
          <View
            className="gap-3 rounded-2xl border-2 p-5"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.accent,
            }}
          >
            <Text
              className="text-base leading-6"
              style={{ color: colors.text }}
            >
              {/* 3 matérias Pro: "Você testou só 3 de N..."; direcao_defensiva
                  (12 grátis de 60): "Você testou 12 de 60..." (sem "só", pois
                  12 já é uma amostra substancial). */}
              {materiaAmostra === 'direcao_defensiva'
                ? `Você testou ${tamanhoAmostra} de ${totalDaMateria}`
                : `Você testou só ${tamanhoAmostra} de ${totalDaMateria}`}{' '}
              perguntas deste módulo. A prova cobra o conteúdo inteiro — libere
              o Acesso Completo para não arriscar reprovar.
            </Text>
            <PrimaryButton
              rotulo="Liberar Acesso Completo — R$ 19,90"
              onPress={() =>
                abrirPaywall(
                  materiaAmostra === 'produtos_perigosos'
                    ? 'produtos_perigosos'
                    : 'materia',
                )
              }
            />
          </View>
        ) : !isPro && !mostrarNudgeRapido ? (
          /* Cartão de conversão genérico: só para quem não é Pro, abaixo do
             placar e sem bloquear a visualização do resultado. Suprimido quando
             o nudge §3.3 do Treino Rápido aparece (mostrarNudgeRapido), para
             não empilhar dois CTAs quase idênticos para o mesmo paywall; nesse
             caso o nudge slim lá embaixo é o único CTA de conversão. */
          <View
            className="gap-3 rounded-2xl border-2 p-5"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.accent,
            }}
          >
            <Text
              className="text-base leading-6"
              style={{ color: colors.text }}
            >
              {aprovado
                ? 'Ótimo começo! Agora teste no banco completo com todas as 4 matérias e placas ONU para garantir sua aprovação.'
                : `Você errou ${qtdErros} ${
                    qtdErros === 1 ? 'questão' : 'questões'
                  }. Libere o modo Revisar Erros, todas as questões comentadas e as placas ONU para passar de primeira.`}
            </Text>
            <PrimaryButton
              rotulo="Liberar Acesso Completo — R$ 19,90"
              onPress={() => abrirPaywall('default')}
            />
          </View>
        ) : null}

        {/* Ação de revisar os erros desta sessão. */}
        {qtdErros > 0 ? (
          <PrimaryButton
            rotulo={`Revisar as ${qtdErros} ${
              qtdErros === 1 ? 'questão que errei' : 'questões que errei'
            }`}
            variante="secundario"
            icone={<Ionicons name="refresh" color={colors.accent} size={22} />}
            onPress={() => {
              if (!isPro) {
                abrirPaywall('revisao_erros');
                return;
              }
              router.push('/quiz/revisao_erros');
            }}
          />
        ) : null}

        {/* Lista recolhível das questões erradas nesta sessão. */}
        {qtdErros > 0 ? (
          <View className="gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver questões que errei"
              onPress={() => setListaAberta((v) => !v)}
              className="min-h-[52px] flex-row items-center justify-between rounded-2xl border-2 px-5 py-4 active:opacity-90"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <Text
                className="text-base font-bold"
                style={{ color: colors.text }}
              >
                Questões que errei ({qtdErros})
              </Text>
              <Ionicons
                name={listaAberta ? 'chevron-up' : 'chevron-down'}
                color={colors.textSecondary}
                size={22}
              />
            </Pressable>

            {listaAberta
              ? errosSessao.map((resposta, idx) => {
                  const questao = questoesPorId.get(resposta.questaoId);
                  if (!questao) {
                    return null;
                  }
                  const gabaritoTexto =
                    questao.alternativas[questao.corretaIndex];
                  const escolhaTexto =
                    questao.alternativas[resposta.escolhaIndex];
                  return (
                    <View
                      key={resposta.questaoId}
                      className="gap-3 rounded-2xl border-2 p-4"
                      style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      }}
                    >
                      {questao.visual ? (
                        <QuestaoVisualCard visual={questao.visual} compacto />
                      ) : null}

                      <View className="flex-row items-start gap-2">
                        <Text
                          className="text-sm font-bold"
                          style={{ color: colors.textSecondary }}
                        >
                          {idx + 1}.
                        </Text>
                        <Text
                          className="flex-1 text-base font-semibold"
                          style={{ color: colors.text }}
                        >
                          {questao.enunciado}
                        </Text>
                      </View>

                      <View
                        className="rounded-xl px-3 py-2"
                        style={{ backgroundColor: colors.danger }}
                      >
                        <Text className="text-sm font-semibold text-white">
                          Sua resposta: {LETRAS[resposta.escolhaIndex] ?? '?'}
                          {escolhaTexto ? ` — ${escolhaTexto}` : ''}
                        </Text>
                      </View>

                      <View
                        className="rounded-xl px-3 py-2"
                        style={{ backgroundColor: colors.success }}
                      >
                        <Text className="text-sm font-semibold text-white">
                          Gabarito: {LETRAS[questao.corretaIndex] ?? '?'}
                          {gabaritoTexto ? ` — ${gabaritoTexto}` : ''}
                        </Text>
                      </View>

                      <View className="gap-1">
                        <Text
                          className="text-sm font-bold"
                          style={{ color: colors.text }}
                        >
                          Explicação
                        </Text>
                        <Text
                          className="text-sm leading-5"
                          style={{ color: colors.textSecondary }}
                        >
                          {questao.explicacao}
                        </Text>
                      </View>
                    </View>
                  );
                })
              : null}
          </View>
        ) : null}

        {/* §3.3 — Nudge anti-repetição: cartão slim e discreto (borda fina,
            sem destaque de acento), não bloqueia o resultado. Fica logo acima
            dos botões finais. O cartão inteiro é tocável -> paywall 'default'.
            Quando este nudge aparece, o cartão de conversão genérico lá em cima
            é suprimido (ver condição !mostrarNudgeRapido), então este é o único
            CTA de conversão na tela — nunca em dose dupla. */}
        {mostrarNudgeRapido ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Liberar Acesso Completo para parar de ver perguntas repetidas"
            onPress={() => abrirPaywall('default')}
            className="flex-row items-center gap-3 rounded-xl border px-4 py-3 active:opacity-90"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <Ionicons
              name="sync-circle-outline"
              color={colors.textSecondary}
              size={22}
            />
            <Text
              className="flex-1 text-sm leading-5"
              style={{ color: colors.textSecondary }}
            >
              Você está treinando só nas {totalFree} perguntas grátis (faltam{' '}
              {totalPagas} que podem cair na prova). Libere o Acesso Completo
              para parar de ver perguntas repetidas.
            </Text>
          </Pressable>
        ) : null}

        <View className="gap-3 pt-2">
          <PrimaryButton
            rotulo="Voltar ao Início"
            variante={isPro ? 'primario' : 'secundario'}
            onPress={() => router.replace('/')}
          />
        </View>
      </ScrollView>

      {/* Alvo de captura fora da tela (não visível), só quando aprovado. */}
      {aprovado ? (
        <View
          style={{ position: 'absolute', left: -9999, top: 0 }}
          pointerEvents="none"
        >
          <StatusAprovadoCard
            ref={statusRef}
            acertos={resultado.acertos}
            total={resultado.total}
            percentual={percentual}
            modo={rotuloDoModo(resultado.modo, resultado.materia)}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}
