import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { getErros, getHistorico } from '@/lib/storage';
import type { ResultadoSimulado } from '@/types';

type Estatisticas = {
  totalSimulados: number;
  ultimo: ResultadoSimulado | null;
  erros: number;
};

const ESTADO_INICIAL: Estatisticas = {
  totalSimulados: 0,
  ultimo: null,
  erros: 0,
};

function CartaoStat({
  rotulo,
  valor,
}: {
  rotulo: string;
  valor: string;
}) {
  return (
    <View className="flex-1 gap-1 rounded-2xl bg-surface-muted p-4">
      <Text className="text-2xl font-bold text-ink">{valor}</Text>
      <Text className="text-sm text-ink-muted">{rotulo}</Text>
    </View>
  );
}

export default function InicioScreen() {
  const [stats, setStats] = useState<Estatisticas>(ESTADO_INICIAL);

  // Recarrega as estatísticas sempre que a tela recebe foco (após simulados).
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      void (async () => {
        const [historico, erros] = await Promise.all([
          getHistorico(),
          getErros(),
        ]);
        if (!ativo) {
          return;
        }
        setStats({
          totalSimulados: historico.length,
          ultimo: historico.length > 0 ? historico[historico.length - 1] : null,
          erros: erros.length,
        });
      })();
      return () => {
        ativo = false;
      };
    }, []),
  );

  const ultimoPercentual =
    stats.ultimo && stats.ultimo.total > 0
      ? Math.round((stats.ultimo.acertos / stats.ultimo.total) * 100)
      : null;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-6 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className="gap-1">
          <Text className="text-3xl font-bold text-ink">Simulado MOPP</Text>
          <Text className="text-base text-ink-muted">
            Estude para a prova do MOPP de forma rápida e offline.
          </Text>
        </View>

        <View className="flex-row gap-3">
          <CartaoStat
            rotulo="Simulados feitos"
            valor={String(stats.totalSimulados)}
          />
          <CartaoStat
            rotulo="Último resultado"
            valor={ultimoPercentual !== null ? `${ultimoPercentual}%` : '—'}
          />
          <CartaoStat rotulo="Erros a revisar" valor={String(stats.erros)} />
        </View>

        <View className="gap-3">
          <PrimaryButton
            rotulo="Iniciar Simulado Rápido"
            icone={<Ionicons name="flash" color="#FFFFFF" size={22} />}
            onPress={() => router.push('/quiz/rapido')}
          />
          <PrimaryButton
            rotulo="Ver Placas"
            variante="secundario"
            icone={<Ionicons name="warning" color="#1D4ED8" size={22} />}
            onPress={() => router.push('/placas')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
