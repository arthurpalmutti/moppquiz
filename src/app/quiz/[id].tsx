import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/PrimaryButton';
import { QuestionCard } from '@/components/QuestionCard';
import { usePaywall } from '@/components/PaywallProvider';
import { loadQuestoes, selecionarQuestoes } from '@/lib/quiz';
import { registrarErros, salvarResultado } from '@/lib/storage';
import type {
  Materia,
  ModoSimulado,
  RespostaUsuario,
  ResultadoSimulado,
} from '@/types';

// Modos válidos aceitos pelo parâmetro de rota [id].
const MODOS_VALIDOS: ModoSimulado[] = ['rapido', 'completo', 'materia'];

function normalizarModo(id: string | undefined): ModoSimulado {
  return MODOS_VALIDOS.includes(id as ModoSimulado)
    ? (id as ModoSimulado)
    : 'rapido';
}

export default function QuizScreen() {
  const params = useLocalSearchParams<{ id: string; materia?: string }>();
  const { abrirPaywall, isPro } = usePaywall();

  const modo = normalizarModo(params.id);
  const materia = params.materia as Materia | undefined;

  // Seleciona as questões uma única vez por sessão (seleção embaralhada).
  const questoes = useMemo(
    () => selecionarQuestoes(loadQuestoes(), modo, { materia }),
    [modo, materia],
  );

  const [indice, setIndice] = useState(0);
  const [escolhaIndex, setEscolhaIndex] = useState<number | null>(null);
  const respostasRef = useRef<RespostaUsuario[]>([]);
  const paywallAbertoRef = useRef(false);

  const questao = questoes[indice];
  const total = questoes.length;
  const ultima = indice === total - 1;

  // Gating real: ao chegar numa questão Pro (isFree:false) sem acesso Pro,
  // abre o paywall uma única vez (guardado por paywallAbertoRef).
  useEffect(() => {
    if (questao && !questao.isFree && !isPro && !paywallAbertoRef.current) {
      paywallAbertoRef.current = true;
      abrirPaywall();
    }
  }, [questao, isPro, abrirPaywall]);

  if (total === 0 || !questao) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-6">
        <Text className="text-center text-lg text-ink-muted">
          Nenhuma questão disponível para este modo.
        </Text>
      </View>
    );
  }

  const escolher = (index: number) => {
    if (escolhaIndex !== null) {
      return;
    }
    setEscolhaIndex(index);
    respostasRef.current.push({
      questaoId: questao.id,
      escolhaIndex: index,
      correta: index === questao.respostaCorreta,
    });
  };

  const finalizar = () => {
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
    const idsErrados = respostas.filter((r) => !r.correta).map((r) => r.questaoId);

    // Persiste o resultado e os erros; a navegação não espera a escrita.
    void salvarResultado(resultado);
    if (idsErrados.length > 0) {
      void registrarErros(idsErrados);
    }

    router.replace({ pathname: '/resultado', params: { id: resultado.id } });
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
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="gap-5 px-5 py-6">
        <Text className="text-sm font-semibold text-ink-muted">
          Questão {indice + 1} de {total}
        </Text>

        <QuestionCard
          questao={questao}
          escolhaIndex={escolhaIndex}
          onEscolher={escolher}
        />
      </ScrollView>

      <View className="border-t border-surface-border bg-surface px-5 py-4">
        <PrimaryButton
          rotulo={ultima ? 'Ver resultado' : 'Próxima'}
          onPress={avancar}
          desabilitado={!respondida}
        />
      </View>
    </View>
  );
}
