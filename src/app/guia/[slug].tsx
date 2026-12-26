import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import { usePaywall } from '@/components/PaywallProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { loadGuia } from '@/lib/quiz';
import { marcarGuiaLido } from '@/lib/storage';
import type { Materia } from '@/types';

// Cor oficial da caixa "Macete de Prova" pedida pela spec (amarelo suave).
const COR_MACETE = '#FEF9C3';

// Gating de matéria do Guia: apenas Direção Defensiva é totalmente liberada;
// as outras quatro matérias exigem Pro para treinar questões. (Mesmo critério
// das notas de migração v1->v2: só direcao_defensiva é aberta por matéria.)
function materiaBloqueada(materia: Materia | undefined): boolean {
  if (!materia) {
    return false;
  }
  return materia !== 'direcao_defensiva';
}

// Estado de "slug desconhecido": mensagem amigável + voltar.
function EstadoVazio() {
  return (
    <SafeAreaView edges={['bottom']} className="flex-1 bg-surface">
      <Stack.Screen options={{ title: 'Guia' }} />
      <View className="flex-1 items-center justify-center gap-4 px-6">
        <Ionicons name="book-outline" color="#475569" size={48} />
        <Text className="text-center text-xl font-bold text-ink">
          Guia não encontrado
        </Text>
        <Text className="text-center text-base text-ink-muted">
          Este módulo do Guia Rápido não existe ou foi movido.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar para o Guia"
          onPress={() => router.back()}
          className="min-h-[52px] items-center justify-center rounded-2xl bg-brand px-6"
        >
          <Text className="text-base font-bold text-white">Voltar</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export default function GuiaLeitorScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isPro, abrirPaywall } = usePaywall();

  const modulo = useMemo(
    () => loadGuia().find((m) => m.slug === slug),
    [slug],
  );

  const [lido, setLido] = useState(false);

  if (!modulo) {
    return <EstadoVazio />;
  }

  // Exemplo inline do painel de segurança apenas no módulo de leitura de placas,
  // ilustrando no card "O painel laranja".
  const mostraExemploPainel = modulo.slug === 'como-ler-placas';

  // Degustação progressiva: em módulo Pro, o usuário gratuito lê só o Card 1
  // (incl. o Macete) e vê um cartão de convite logo abaixo. O módulo grátis
  // (como-ler-placas) e o usuário Pro leem todos os cards.
  const degustacao = !modulo.isFree && !isPro;
  const cardsVisiveis = degustacao ? modulo.cards.slice(0, 1) : modulo.cards;
  const cardsRestantes = modulo.cards.length - cardsVisiveis.length;

  const marcarComoLido = async () => {
    await marcarGuiaLido(modulo.slug);
    setLido(true);
  };

  const treinarMateria = () => {
    const materia = modulo.materiaRelacionada;
    if (!materia) {
      return;
    }
    if (materiaBloqueada(materia) && !isPro) {
      abrirPaywall('materia');
      return;
    }
    router.push(`/quiz/materia?materia=${materia}`);
  };

  return (
    <SafeAreaView edges={['bottom']} className="flex-1 bg-surface">
      {/* Título do header = título do módulo. */}
      <Stack.Screen options={{ title: modulo.titulo }} />
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-6 px-5"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink">{modulo.titulo}</Text>
          <Text className="text-base text-ink-muted">{modulo.descricao}</Text>
        </View>

        {cardsVisiveis.map((card, idx) => {
          const exemploNestecard =
            mostraExemploPainel && card.titulo === 'O painel laranja';

          return (
            <View
              key={`${modulo.slug}-${idx}`}
              className="gap-3 rounded-2xl border-2 border-surface-border bg-surface p-5"
            >
              <Text className="text-lg font-bold text-ink">{card.titulo}</Text>

              <View className="gap-2">
                {card.bullets.map((bullet, bIdx) => (
                  <View key={bIdx} className="flex-row gap-2">
                    <Text className="text-base text-brand">•</Text>
                    <Text className="flex-1 text-base leading-6 text-ink">
                      {bullet}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Exemplo visual do painel de segurança (só em como-ler-placas). */}
              {exemploNestecard ? (
                <View className="items-center gap-2 py-2">
                  <PainelSeguranca numeroRisco="33" numeroOnu="1203" />
                  <Text className="text-sm text-ink-muted">
                    Exemplo: risco 33 (líquido muito inflamável) · ONU 1203
                    (gasolina).
                  </Text>
                </View>
              ) : null}

              {/* Caixa "Macete de Prova". */}
              {card.macete ? (
                <View
                  className="flex-row gap-3 rounded-xl p-4"
                  style={{ backgroundColor: COR_MACETE }}
                >
                  <Ionicons name="bulb" color="#CA8A04" size={22} />
                  <View className="flex-1 gap-1">
                    <Text className="text-sm font-bold text-ink">
                      Macete de Prova
                    </Text>
                    <Text className="text-base leading-6 text-ink">
                      {card.macete}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}

        {/* Convite suave de conversão: aparece após o Card 1 na degustação. */}
        {degustacao && cardsRestantes > 0 ? (
          <View className="gap-3 rounded-2xl border-2 border-brand-light bg-surface-muted p-5">
            <View className="flex-row items-center gap-3">
              <Ionicons name="bulb" color="#1D4ED8" size={24} />
              <Text className="flex-1 text-base font-bold text-ink">
                Mais {cardsRestantes} cards de macetes neste guia
              </Text>
            </View>
            <Text className="text-sm leading-5 text-ink-muted">
              Libere o Guia Rápido completo e estude todos os macetes de prova
              deste módulo.
            </Text>
            <PrimaryButton
              rotulo="Liberar Acesso Completo — R$ 29,90"
              onPress={() => abrirPaywall('guia')}
            />
          </View>
        ) : null}

        {/* Botões de fim de módulo. */}
        <View className="gap-3 pt-2">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: lido }}
            accessibilityLabel="Marcar guia como lido"
            onPress={marcarComoLido}
            disabled={lido}
            className={`min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl px-6 ${
              lido ? 'bg-success' : 'border-2 border-success bg-surface'
            }`}
          >
            <Ionicons
              name={lido ? 'checkmark-circle' : 'checkmark'}
              color={lido ? '#FFFFFF' : '#16A34A'}
              size={22}
            />
            <Text
              className={`text-base font-bold ${
                lido ? 'text-white' : 'text-success'
              }`}
            >
              {lido ? 'Guia marcado como lido' : 'Marcar guia como lido ✓'}
            </Text>
          </Pressable>

          {modulo.materiaRelacionada ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Treinar questões dessa matéria"
              onPress={treinarMateria}
              className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-brand px-6 active:opacity-90"
            >
              <Ionicons name="barbell" color="#FFFFFF" size={22} />
              <Text className="text-base font-bold text-white">
                Treinar questões dessa matéria
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
