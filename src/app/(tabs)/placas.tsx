import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ionicons } from '@expo/vector-icons';

import { Flashcard } from '@/components/Flashcard';
import { usePaywall } from '@/components/PaywallProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { loadPlacas } from '@/lib/quiz';
import { getPlacasMemorizadas } from '@/lib/storage';

type Filtro = 'todas' | 'rotulo' | 'painel';

const PILLS: { chave: Filtro; rotulo: string }[] = [
  { chave: 'todas', rotulo: 'Todas' },
  { chave: 'rotulo', rotulo: 'Rótulos de Risco' },
  { chave: 'painel', rotulo: 'Painéis ONU' },
];

export default function PlacasScreen() {
  const { isPro, abrirPaywall } = usePaywall();
  const placas = loadPlacas();

  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [memorizadas, setMemorizadas] = useState<string[]>([]);

  // Recarrega o conjunto de placas memorizadas sempre que a tela ganha foco e
  // sempre que uma placa é alternada (via onMemorizadaChange do Flashcard).
  const recarregarMemorizadas = useCallback(() => {
    getPlacasMemorizadas().then(setMemorizadas);
  }, []);

  useFocusEffect(
    useCallback(() => {
      recarregarMemorizadas();
    }, [recarregarMemorizadas]),
  );

  const placasFiltradas = useMemo(
    () => (filtro === 'todas' ? placas : placas.filter((p) => p.tipo === filtro)),
    [placas, filtro],
  );

  // Paywall progressivo: para o usuário gratuito, lista primeiro as placas
  // livres (sem cadeados intercalados) e resume as bloqueadas em um único bloco
  // de convite. O usuário Pro vê todas as placas normalmente.
  const placasLivres = useMemo(
    () => (isPro ? placasFiltradas : placasFiltradas.filter((p) => p.isFree)),
    [placasFiltradas, isPro],
  );
  const qtdBloqueadas = isPro
    ? 0
    : placasFiltradas.length - placasLivres.length;

  // Título do bloco de convite conforme o filtro atual. Em "Todas" o texto fixo
  // da especificação ("+18 rótulos de risco e painéis ONU no Acesso Completo");
  // nos demais filtros, uma versão coerente com a quantidade dinâmica.
  const tituloBloqueio =
    filtro === 'todas'
      ? `+${qtdBloqueadas} rótulos de risco e painéis ONU no Acesso Completo`
      : filtro === 'rotulo'
        ? `+${qtdBloqueadas} rótulos de risco no Acesso Completo`
        : `+${qtdBloqueadas} painéis ONU no Acesso Completo`;

  // Progresso: quantas das placas existentes já foram decoradas (sempre contra
  // o total completo de placas, independentemente do acesso/filtro).
  const total = placas.length;
  const decoradas = memorizadas.length;
  const percentual = total > 0 ? Math.round((decoradas / total) * 100) : 0;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink">Placas de Perigo</Text>
          <Text className="text-base text-ink-muted">
            Toque num cartão para ver o significado e marque as que já decorou.
          </Text>
        </View>

        {/* Barra de progresso discreta. */}
        <View className="gap-1">
          <Text className="text-sm font-semibold text-ink-muted">
            {decoradas} de {total} placas memorizadas
          </Text>
          <View className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <View
              className="h-2 rounded-full bg-success"
              style={{ width: `${percentual}%` }}
            />
          </View>
        </View>

        {/* Pílulas de filtro. */}
        <View className="flex-row flex-wrap gap-2">
          {PILLS.map((pill) => {
            const ativo = filtro === pill.chave;
            return (
              <Pressable
                key={pill.chave}
                accessibilityRole="button"
                accessibilityState={{ selected: ativo }}
                accessibilityLabel={`Filtrar: ${pill.rotulo}`}
                onPress={() => setFiltro(pill.chave)}
                className={`min-h-[40px] justify-center rounded-full px-4 py-2 ${
                  ativo ? 'bg-brand' : 'bg-surface-muted border border-surface-border'
                }`}
              >
                <Text
                  className={`text-sm font-bold ${ativo ? 'text-white' : 'text-ink'}`}
                >
                  {pill.rotulo}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="gap-4">
          {/* Placas livres primeiro, sem cadeados intercalados. */}
          {placasLivres.map((placa) => (
            <Flashcard
              key={placa.id}
              placa={placa}
              // Sob o novo design, os itens listados para o usuário gratuito são
              // todos livres: nunca bloqueados individualmente.
              bloqueada={false}
              onMemorizadaChange={recarregarMemorizadas}
            />
          ))}

          {/* Bloco único de convite que substitui os cartões bloqueados. */}
          {qtdBloqueadas > 0 ? (
            <View className="gap-3 rounded-2xl border-2 border-brand-light bg-surface-muted p-5">
              <View className="flex-row items-center gap-3">
                <Ionicons name="lock-closed" color="#1D4ED8" size={24} />
                <Text className="flex-1 text-base font-bold text-ink">
                  {tituloBloqueio}
                </Text>
              </View>
              <Text className="text-sm leading-5 text-ink-muted">
                Decore todas as classes de risco e os painéis ONU em flashcards
                visuais.
              </Text>
              <PrimaryButton
                rotulo="Liberar Acesso Completo — R$ 29,90"
                onPress={() => abrirPaywall('placas')}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
