import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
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
import { QuestionCard } from '@/components/QuestionCard';
import {
  DesafioShareCard,
  DESAFIO_SINAIS_PADRAO,
  type DesafioPlaca,
  type ShareCardRef,
} from '@/components/share/DesafioShareCard';
import { usePaywall } from '@/components/PaywallProvider';
import { useCompartilharImagem } from '@/lib/share';
import { useTheme } from '@/lib/theme';
import { loadQuestoes, materiaTemAmostra, selecionarQuestoes } from '@/lib/quiz';
import {
  getErros,
  incrementarFullExamsUsed,
  registrarErros,
  removerErro,
  salvarResultado,
} from '@/lib/storage';
import type {
  Materia,
  ModoSimulado,
  Questao,
  RespostaUsuario,
  ResultadoSimulado,
} from '@/types';

// Modos válidos aceitos pelo parâmetro de rota [id].
const MODOS_VALIDOS: ModoSimulado[] = [
  'rapido',
  'completo',
  'materia',
  'revisao_erros',
];

function normalizarModo(id: string | undefined): ModoSimulado {
  return MODOS_VALIDOS.includes(id as ModoSimulado)
    ? (id as ModoSimulado)
    : 'rapido';
}

export default function QuizScreen() {
  const params = useLocalSearchParams<{ id: string; materia?: string }>();
  const { abrirPaywall, isPro } = usePaywall();
  const { colors } = useTheme();

  const modo = normalizarModo(params.id);
  const materia = params.materia as Materia | undefined;

  // A 'completo' do usuário gratuito é a amostra única de prova real: puxa do
  // banco inteiro (NÃO força somenteGratis) e, por isso, a tela de bloqueio por
  // questão NÃO deve disparar durante essa amostra legítima. Nos demais modos
  // sem Pro mantemos somenteGratis para nunca interromper a sessão.
  const completoGratisAmostra = modo === 'completo' && !isPro;
  const somenteGratis = !isPro && !completoGratisAmostra;

  // Amostra grátis de matéria: usuário gratuito nas 4 matérias Pro abre apenas
  // as 3 questões livres em ordem estável (direcao_defensiva abre todas as 12).
  const amostraMateria =
    modo === 'materia' && !isPro && materiaTemAmostra(materia);

  // A seleção é assíncrona porque 'revisao_erros' precisa ler os ids salvos.
  const [questoes, setQuestoes] = useState<Questao[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [indice, setIndice] = useState(0);
  const [escolhaIndex, setEscolhaIndex] = useState<number | null>(null);
  const respostasRef = useRef<RespostaUsuario[]>([]);
  // Garante que o contador de provas completas gratuitas seja incrementado
  // exatamente UMA vez por sessão (ao finalizar), nunca a cada render.
  const contadorIncrementado = useRef(false);

  // Monta a sessão uma única vez por combinação modo/materia/acesso.
  useEffect(() => {
    let ativo = true;
    void (async () => {
      const errosIds =
        modo === 'revisao_erros' ? await getErros() : undefined;
      const selecionadas = selecionarQuestoes(loadQuestoes(), modo, {
        materia,
        somenteGratis,
        errosIds,
        amostraMateria,
      });
      if (!ativo) {
        return;
      }
      setQuestoes(selecionadas);
      setCarregando(false);
    })();
    return () => {
      ativo = false;
    };
  }, [modo, materia, somenteGratis, amostraMateria]);

  // Compartilhamento do desafio visual (WhatsApp). O alvo de captura fica fora
  // da tela; o botão só aparece em questões com placa (questao.visual).
  const desafioRef = useRef<ShareCardRef>(null);
  const { compartilhando, compartilhar } = useCompartilharImagem();

  const questao = questoes[indice];
  const total = questoes.length;
  const ultima = indice === total - 1;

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

  // Estado vazio específico da Revisão de Erros: nenhum erro salvo para revisar.
  if (modo === 'revisao_erros' && total === 0) {
    return (
      <SafeAreaView
        edges={['bottom']}
        className="flex-1 items-center justify-center gap-4 px-6"
        style={{ backgroundColor: colors.bg }}
      >
        <Ionicons
          name="checkmark-done-circle"
          color={colors.success}
          size={48}
        />
        <Text
          className="text-center text-xl font-bold"
          style={{ color: colors.text }}
        >
          Nenhum erro para revisar
        </Text>
        <Text
          className="text-center text-base"
          style={{ color: colors.textSecondary }}
        >
          Você não tem questões erradas pendentes. Faça um simulado para treinar
          e revisar seus erros aqui.
        </Text>
        <View className="w-full max-w-xs gap-3">
          <PrimaryButton
            rotulo="Ir para o Início"
            onPress={() => router.replace('/')}
          />
          <PrimaryButton
            rotulo="Voltar"
            variante="secundario"
            onPress={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  // Defesa em profundidade: a seleção já garante que um usuário sem Pro não
  // recebe questões Pro. Ainda assim, caso uma questão Pro chegue à tela sem
  // acesso, o conteúdo NÃO é renderizado: mostra o bloqueio com cadeado. Esse
  // backstop NÃO se aplica à amostra gratuita de prova completa, que puxa do
  // banco inteiro de propósito (spec 7.1).
  if (questao && !questao.isFree && !isPro && !completoGratisAmostra) {
    return (
      <SafeAreaView
        edges={['bottom']}
        className="flex-1 items-center justify-center gap-4 px-6"
        style={{ backgroundColor: colors.bg }}
      >
        <Ionicons name="lock-closed" color={colors.textSecondary} size={40} />
        <Text
          className="text-center text-xl font-bold"
          style={{ color: colors.text }}
        >
          Questão do Acesso Completo
        </Text>
        <Text
          className="text-center text-base"
          style={{ color: colors.textSecondary }}
        >
          Libere o acesso completo para ver todas as questões dos simulados.
        </Text>
        <View className="w-full max-w-xs gap-3">
          <PrimaryButton
            rotulo="Liberar Acesso Completo"
            onPress={() => abrirPaywall('default')}
          />
          <PrimaryButton
            rotulo="Voltar"
            variante="secundario"
            onPress={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (total === 0 || !questao) {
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
          Nenhuma questão disponível para este modo.
        </Text>
        <View className="mt-6 w-full max-w-xs">
          <PrimaryButton
            rotulo="Voltar"
            variante="secundario"
            onPress={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const escolher = (index: number) => {
    if (escolhaIndex !== null) {
      return;
    }
    setEscolhaIndex(index);
    const correta = index === questao.corretaIndex;
    respostasRef.current.push({
      questaoId: questao.id,
      escolhaIndex: index,
      correta,
    });
    // Ao acertar (em qualquer modo), a questão sai da lista de erros a revisar.
    if (correta) {
      void removerErro(questao.id);
    }
  };

  const finalizar = () => {
    // A primeira prova completa gratuita só é "gasta" quando o usuário de fato
    // chega ao fim da sessão (aqui), não ao abrir a tela. Abrir e abandonar sem
    // finalizar NÃO consome a tentativa gratuita. O latch garante contagem única
    // por sessão; Pro e demais modos nunca incrementam.
    if (completoGratisAmostra && !contadorIncrementado.current) {
      contadorIncrementado.current = true;
      void incrementarFullExamsUsed();
    }

    const respostas = respostasRef.current;
    const acertos = respostas.filter((r) => r.correta).length;
    const resultado: ResultadoSimulado = {
      id: String(Date.now()),
      modo,
      materia,
      data: new Date().toISOString(),
      total: respostas.length,
      acertos,
      respostas,
    };
    const idsErrados = respostas
      .filter((r) => !r.correta)
      .map((r) => r.questaoId);

    // Persiste o resultado e os erros; a navegação não espera a escrita.
    void salvarResultado(resultado);
    if (idsErrados.length > 0) {
      void registrarErros(idsErrados);
    }

    router.replace({
      pathname: '/resultado',
      params: {
        id: resultado.id,
        // Marca a sessão como amostra grátis de matéria para a tela de
        // resultado exibir o cartão contextual de conversão da matéria.
        ...(amostraMateria && materia ? { amostraMateria: materia } : {}),
      },
    });
  };

  const avancar = () => {
    if (ultima) {
      finalizar();
      return;
    }
    setIndice((i) => i + 1);
    setEscolhaIndex(null);
  };

  const respondida = escolhaIndex !== null;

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
        <View className="flex-row items-center justify-between gap-3">
          <Text
            className="text-sm font-semibold"
            style={{ color: colors.textSecondary }}
          >
            Questão {indice + 1} de {total}
          </Text>
          <View
            className="rounded-full px-3 py-1"
            style={{ backgroundColor: colors.surface }}
          >
            <Text
              className="text-xs font-bold"
              style={{ color: colors.textSecondary }}
            >
              {ROTULO_MATERIA[questao.materia]}
            </Text>
          </View>
        </View>

        {questao.visual ? <QuestaoVisualCard visual={questao.visual} /> : null}

        {/* Desafiar no WhatsApp: discreto, só em questões visuais. Compartilha
            a placa + o enunciado SEM revelar a resposta. */}
        {questao.visual ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Desafiar no WhatsApp"
            disabled={compartilhando}
            onPress={() =>
              compartilhar(desafioRef, {
                dialogTitle: 'Desafiar no WhatsApp',
              })
            }
            className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border px-4 py-2 active:opacity-90"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            {compartilhando ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Ionicons name="logo-whatsapp" color="#16A34A" size={18} />
            )}
            <Text
              className="text-sm font-bold"
              style={{ color: colors.text }}
            >
              {compartilhando ? 'Gerando imagem…' : 'Desafiar no WhatsApp'}
            </Text>
          </Pressable>
        ) : null}

        <QuestionCard
          questao={questao}
          escolhaIndex={escolhaIndex}
          onEscolher={escolher}
        />
      </ScrollView>

      {/* Alvo de captura fora da tela (não visível ao usuário), em alta
          fidelidade. Montado só quando há placa na questão. */}
      {questao.visual ? (
        <View
          style={{ position: 'absolute', left: -9999, top: 0 }}
          pointerEvents="none"
        >
          {/* Legenda genérica (nunca o enunciado): alguns enunciados visuais
              citam o produto/gabarito e vazariam a resposta do desafio. */}
          <DesafioShareCard
            ref={desafioRef}
            placa={questao.visual as DesafioPlaca}
            desafio={DESAFIO_SINAIS_PADRAO}
          />
        </View>
      ) : null}

      <View
        className="border-t px-5 py-4"
        style={{ backgroundColor: colors.surface, borderTopColor: colors.border }}
      >
        <PrimaryButton
          rotulo={ultima ? 'Ver resultado' : 'Próxima'}
          onPress={avancar}
          desabilitado={!respondida}
        />
      </View>
    </SafeAreaView>
  );
}

// Rótulos curtos em pt-BR por matéria, para a tag de progresso.
const ROTULO_MATERIA: Record<Materia, string> = {
  legislacao: 'Legislação',
  direcao_defensiva: 'Direção Defensiva',
  produtos_perigosos: 'Produtos Perigosos',
  prevencao_incendio: 'Prevenção e Incêndios',
};
