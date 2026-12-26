import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { loadGuia } from '@/lib/quiz';
import { getGuiasLidos } from '@/lib/storage';

function SeloPro() {
  return (
    <View className="rounded-full bg-brand-light px-3 py-1">
      <Text className="text-xs font-bold text-white">PRO</Text>
    </View>
  );
}

export default function GuiaScreen() {
  const { isPro, abrirPaywall } = usePaywall();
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
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink">Guia Rápido</Text>
          <Text className="text-base text-ink-muted">
            A Cola do Aprovado: os pontos que mais caem na prova, direto ao
            ponto.
          </Text>
        </View>

        {/* Resumo discreto de progresso. */}
        <View className="flex-row items-center gap-2 self-start rounded-full bg-surface-muted px-4 py-2">
          <Ionicons name="checkmark-done" color="#16A34A" size={18} />
          <Text className="text-sm font-semibold text-ink-muted">
            {totalLidos}/{modulos.length} lidos
          </Text>
        </View>

        <View className="gap-4">
          {modulos.map((modulo) => {
            const bloqueada = !modulo.isFree && !isPro;
            const lido = lidos.includes(modulo.slug);

            const aoTocar = () => {
              if (bloqueada) {
                abrirPaywall('guia');
                return;
              }
              router.push(`/guia/${modulo.slug}`);
            };

            return (
              <Pressable
                key={modulo.slug}
                accessibilityRole="button"
                accessibilityLabel={modulo.titulo}
                onPress={aoTocar}
                className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 border-surface-border bg-surface p-5 active:bg-surface-muted"
              >
                <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
                  <Ionicons
                    name={bloqueada ? 'lock-closed' : 'book'}
                    color="#FFFFFF"
                    size={24}
                  />
                </View>
                <View className="flex-1 gap-1">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="text-lg font-bold text-ink">
                      {modulo.titulo}
                    </Text>
                    {bloqueada ? <SeloPro /> : null}
                    {lido && !bloqueada ? (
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
                  <Text className="text-sm text-ink-muted">
                    {modulo.descricao}
                  </Text>
                  <Text className="text-xs font-semibold text-ink-muted">
                    {modulo.cards.length} tópicos
                  </Text>
                </View>
                <Ionicons
                  name={bloqueada ? 'lock-closed' : 'chevron-forward'}
                  color="#475569"
                  size={22}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
