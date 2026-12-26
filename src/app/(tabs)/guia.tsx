import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { loadGuia } from '@/lib/quiz';
import { getGuiasLidos } from '@/lib/storage';

// Tag discreta "1º card grátis" nos módulos Pro para o usuário gratuito:
// sinaliza a degustação (Card 1 liberado) sem bloquear a abertura do módulo.
function TagPrimeiroCard() {
  return (
    <View className="rounded-full bg-success/10 px-3 py-1">
      <Text className="text-xs font-bold text-success">1º card grátis</Text>
    </View>
  );
}

export default function GuiaScreen() {
  const { isPro } = usePaywall();
  const modulos = loadGuia();

  const [lidos, setLidos] = useState<string[]>([]);

  // Recarrega os módulos lidos sempre que a tela ganha foco (ex.: ao voltar do
  // leitor após marcar um guia como lido).
  useFocusEffect(
    useCallback(() => {
      getGuiasLidos().then(setLidos);
    }, []),
  );

  const totalLidos = lidos.length;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink dark:text-ink-darkmode">
            Guia Rápido
          </Text>
          <Text className="text-base text-inkMuted dark:text-inkMuted-dark">
            A Cola do Aprovado: os pontos que mais caem na prova, direto ao
            ponto.
          </Text>
        </View>

        {/* Resumo discreto de progresso. */}
        <View className="flex-row items-center gap-2 self-start rounded-full bg-card px-4 py-2 dark:bg-card-dark">
          <Ionicons name="checkmark-done" color="#16A34A" size={18} />
          <Text className="text-sm font-semibold text-inkMuted dark:text-inkMuted-dark">
            {totalLidos}/{modulos.length} lidos
          </Text>
        </View>

        <View className="gap-4">
          {modulos.map((modulo) => {
            // Paywall progressivo: todo módulo abre. Os módulos Pro mostram a
            // tag "1º card grátis" para o usuário gratuito; o bloqueio dos
            // demais cards acontece dentro do leitor (guia/[slug]).
            const mostraAmostra = !modulo.isFree && !isPro;
            const lido = lidos.includes(modulo.slug);

            const aoTocar = () => {
              router.push(`/guia/${modulo.slug}`);
            };

            return (
              <Pressable
                key={modulo.slug}
                accessibilityRole="button"
                accessibilityLabel={modulo.titulo}
                onPress={aoTocar}
                className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 border-cardBorder bg-card p-5 active:opacity-90 dark:border-cardBorder-dark dark:bg-card-dark"
              >
                <View className="h-12 w-12 items-center justify-center rounded-full bg-mopp dark:bg-mopp-hi">
                  <Ionicons name="book" color="#FFFFFF" size={24} />
                </View>
                <View className="flex-1 gap-1">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="text-lg font-bold text-ink dark:text-ink-darkmode">
                      {modulo.titulo}
                    </Text>
                    {mostraAmostra ? <TagPrimeiroCard /> : null}
                    {lido ? (
                      <View className="flex-row items-center gap-1 rounded-full bg-success/10 px-2 py-0.5">
                        <Ionicons
                          name="checkmark-circle"
                          color="#16A34A"
                          size={14}
                        />
                        <Text className="text-xs font-bold text-success">
                          Lido
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text className="text-sm text-inkMuted dark:text-inkMuted-dark">
                    {modulo.descricao}
                  </Text>
                  <Text className="text-xs font-semibold text-inkMuted dark:text-inkMuted-dark">
                    {modulo.cards.length} tópicos
                  </Text>
                </View>
                <Ionicons name="chevron-forward" color="#94A3B8" size={22} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
