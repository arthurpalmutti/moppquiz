import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { loadGuia } from '@/lib/quiz';
import { getGuiasLidos } from '@/lib/storage';
import { useTheme } from '@/lib/theme';

// Tag discreta "1º card grátis" nos módulos Pro para o usuário gratuito:
// sinaliza a degustação (Card 1 liberado) sem bloquear a abertura do módulo.
// Lê o tema diretamente para acompanhar o toggle.
function TagPrimeiroCard() {
  const { colors } = useTheme();
  return (
    <View
      className="rounded-full px-3 py-1"
      style={{ backgroundColor: `${colors.success}1A` }}
    >
      <Text className="text-xs font-bold" style={{ color: colors.success }}>
        1º card grátis
      </Text>
    </View>
  );
}

export default function GuiaScreen() {
  const { isPro } = usePaywall();
  const { colors } = useTheme();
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
    <SafeAreaView
      edges={['top']}
      className="flex-1"
      style={{ backgroundColor: colors.bg }}
    >
      <ScrollView
        className="flex-1"
        style={{ backgroundColor: colors.bg }}
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold" style={{ color: colors.text }}>
            Guia Rápido
          </Text>
          <Text className="text-base" style={{ color: colors.textSecondary }}>
            A Cola do Aprovado: os pontos que mais caem na prova, direto ao
            ponto.
          </Text>
        </View>

        {/* Resumo discreto de progresso. */}
        <View
          className="flex-row items-center gap-2 self-start rounded-full px-4 py-2"
          style={{ backgroundColor: colors.surface }}
        >
          <Ionicons name="checkmark-done" color={colors.success} size={18} />
          <Text
            className="text-sm font-semibold"
            style={{ color: colors.textSecondary }}
          >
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
                className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 p-5 active:opacity-90"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
              >
                <View
                  className="h-12 w-12 items-center justify-center rounded-full"
                  style={{ backgroundColor: colors.accent }}
                >
                  <Ionicons name="book" color="#FFFFFF" size={24} />
                </View>
                <View className="flex-1 gap-1">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text
                      className="text-lg font-bold"
                      style={{ color: colors.text }}
                    >
                      {modulo.titulo}
                    </Text>
                    {mostraAmostra ? <TagPrimeiroCard /> : null}
                    {lido ? (
                      <View
                        className="flex-row items-center gap-1 rounded-full px-2 py-0.5"
                        style={{ backgroundColor: `${colors.success}1A` }}
                      >
                        <Ionicons
                          name="checkmark-circle"
                          color={colors.success}
                          size={14}
                        />
                        <Text
                          className="text-xs font-bold"
                          style={{ color: colors.success }}
                        >
                          Lido
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    className="text-sm"
                    style={{ color: colors.textSecondary }}
                  >
                    {modulo.descricao}
                  </Text>
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: colors.textSecondary }}
                  >
                    {modulo.cards.length} tópicos
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  color={colors.textSecondary}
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
