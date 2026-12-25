import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { loadQuestoes } from '@/lib/quiz';
import { getHistorico } from '@/lib/storage';
import type { Questao, ResultadoSimulado } from '@/types';

// Letras indicadoras das alternativas.
const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];

// Percentual mínimo para considerar o simulado como aprovado.
const PERCENTUAL_APROVACAO = 70;

export default function ResultadoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [carregando, setCarregando] = useState(true);
  const [resultado, setResultado] = useState<ResultadoSimulado | null>(null);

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
        setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [id]);

  if (carregando) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        className="flex-1 items-center justify-center bg-surface"
      >
        <ActivityIndicator size="large" color="#1D4ED8" />
      </SafeAreaView>
    );
  }

  if (!resultado) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        className="flex-1 items-center justify-center bg-surface px-6"
      >
        <Text className="text-center text-lg text-ink-muted">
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
  const aprovado = percentual >= PERCENTUAL_APROVACAO;

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-surface">
      <ScrollView
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View
          className={`items-center gap-2 rounded-2xl p-6 ${
            aprovado ? 'bg-success' : 'bg-danger'
          }`}
        >
          <Text className="text-lg font-semibold text-white">
            {aprovado ? 'Aprovado!' : 'Continue treinando'}
          </Text>
          <Text className="text-5xl font-bold text-white">{percentual}%</Text>
          <Text className="text-base text-white">
            {resultado.acertos} de {resultado.total} acertos
          </Text>
        </View>

        <Text className="text-xl font-bold text-ink">Revisão das questões</Text>

        {resultado.respostas.map((resposta, idx) => {
          const questao = questoesPorId.get(resposta.questaoId);
          if (!questao) {
            return null;
          }
          const respostaCorretaTexto =
            questao.alternativas[questao.respostaCorreta];
          const escolhaTexto = questao.alternativas[resposta.escolhaIndex];
          return (
            <View
              key={resposta.questaoId}
              className="gap-3 rounded-2xl border-2 border-surface-border bg-surface p-4"
            >
              <View className="flex-row items-start gap-2">
                <Text className="text-sm font-bold text-ink-muted">
                  {idx + 1}.
                </Text>
                <Text className="flex-1 text-base font-semibold text-ink">
                  {questao.enunciado}
                </Text>
              </View>

              <View
                className={`rounded-xl px-3 py-2 ${
                  resposta.correta ? 'bg-success' : 'bg-danger'
                }`}
              >
                <Text className="text-sm font-semibold text-white">
                  Sua resposta: {LETRAS[resposta.escolhaIndex] ?? '?'}
                  {escolhaTexto ? ` — ${escolhaTexto}` : ''}
                </Text>
              </View>

              {!resposta.correta ? (
                <View className="rounded-xl bg-surface-muted px-3 py-2">
                  <Text className="text-sm font-semibold text-ink">
                    Resposta correta: {LETRAS[questao.respostaCorreta] ?? '?'}
                    {respostaCorretaTexto ? ` — ${respostaCorretaTexto}` : ''}
                  </Text>
                </View>
              ) : null}

              <View className="gap-1">
                <Text className="text-sm font-bold text-ink">Explicação</Text>
                <Text className="text-sm leading-5 text-ink-muted">
                  {questao.explicacao}
                </Text>
              </View>
            </View>
          );
        })}

        <View className="gap-3 pt-2">
          <PrimaryButton
            rotulo="Refazer"
            onPress={() => router.replace('/simulados')}
          />
          <PrimaryButton
            rotulo="Início"
            variante="secundario"
            onPress={() => router.replace('/')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
