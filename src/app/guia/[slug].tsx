import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import { usePaywall } from '@/components/PaywallProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { GuiaShareCard } from '@/components/share/GuiaShareCard';
import type { ShareCardRef } from '@/components/share/types';
import { loadGuia } from '@/lib/quiz';
import { useCompartilharImagem } from '@/lib/share';
import { marcarGuiaLido } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import type { Materia } from '@/types';

// Cor oficial da caixa "Macete de Prova" pedida pela spec (amarelo suave).
const COR_MACETE = '#FEF9C3';

// Fundo claro neutro para o exemplo do painel (mantém contraste no Modo Noite).
const COR_FUNDO_PLACA = '#F8FAFC';
// Texto escuro fixo para fundos claros forçados (caixa amarela / exemplo).
const COR_TEXTO_ESCURO = '#0F172A';
const COR_TEXTO_CLARO = '#475569';

// Gating de matéria do Guia: apenas Direção Defensiva é totalmente liberada;
// as outras três matérias exigem Pro para treinar questões. (Mesmo critério
// das notas de migração v1->v2: só direcao_defensiva é aberta por matéria.)
function materiaBloqueada(materia: Materia | undefined): boolean {
  if (!materia) {
    return false;
  }
  return materia !== 'direcao_defensiva';
}

// Estado de "slug desconhecido": mensagem amigável + voltar.
function EstadoVazio() {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={['bottom']}
      className="flex-1"
      style={{ backgroundColor: colors.bg }}
    >
      <Stack.Screen options={{ title: 'Guia' }} />
      <View className="flex-1 items-center justify-center gap-4 px-6">
        <Ionicons name="book-outline" color={colors.textSecondary} size={48} />
        <Text
          className="text-center text-xl font-bold"
          style={{ color: colors.text }}
        >
          Guia não encontrado
        </Text>
        <Text
          className="text-center text-base"
          style={{ color: colors.textSecondary }}
        >
          Este módulo do Guia Rápido não existe ou foi movido.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar para o Guia"
          onPress={() => router.back()}
          className="min-h-[52px] items-center justify-center rounded-2xl px-6"
          style={{ backgroundColor: colors.accent }}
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
  const { colors } = useTheme();

  const modulo = useMemo(
    () => loadGuia().find((m) => m.slug === slug),
    [slug],
  );

  const [lido, setLido] = useState(false);

  // Compartilhamento por card (WhatsApp). Cada card visível tem seu próprio
  // alvo de captura fora da tela; os refs ficam num mapa por índice para não
  // depender da quantidade de cards. O índice tocado guia o loading do botão.
  const cardRefs = useRef<Record<number, ShareCardRef | null>>({});
  const { compartilhando, compartilhar } = useCompartilharImagem();
  const [indiceCompartilhando, setIndiceCompartilhando] = useState<number | null>(
    null,
  );

  const compartilharCard = async (idx: number) => {
    setIndiceCompartilhando(idx);
    try {
      await compartilhar(
        { current: cardRefs.current[idx] ?? null },
        { dialogTitle: 'Enviar no WhatsApp' },
      );
    } finally {
      setIndiceCompartilhando(null);
    }
  };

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
    <SafeAreaView
      edges={['bottom']}
      className="flex-1"
      style={{ backgroundColor: colors.bg }}
    >
      {/* Título do header = título do módulo. */}
      <Stack.Screen options={{ title: modulo.titulo }} />
      <ScrollView
        className="flex-1"
        style={{ backgroundColor: colors.bg }}
        contentContainerClassName="gap-6 px-5"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold" style={{ color: colors.text }}>
            {modulo.titulo}
          </Text>
          <Text className="text-base" style={{ color: colors.textSecondary }}>
            {modulo.descricao}
          </Text>
        </View>

        {cardsVisiveis.map((card, idx) => {
          const exemploNestecard =
            mostraExemploPainel && card.titulo === 'O painel laranja';

          return (
            <View
              key={`${modulo.slug}-${idx}`}
              className="gap-3 rounded-2xl border-2 p-5"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <Text
                className="text-lg font-bold"
                style={{ color: colors.text }}
              >
                {card.titulo}
              </Text>

              <View className="gap-2">
                {card.bullets.map((bullet, bIdx) => (
                  <View key={bIdx} className="flex-row gap-2">
                    <Text
                      className="text-base"
                      style={{ color: colors.accent }}
                    >
                      •
                    </Text>
                    <Text
                      className="flex-1 text-base leading-6"
                      style={{ color: colors.text }}
                    >
                      {bullet}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Exemplo visual do painel de segurança (só em como-ler-placas). */}
              {exemploNestecard ? (
                <View
                  className="items-center gap-2 rounded-xl py-3"
                  style={{ backgroundColor: COR_FUNDO_PLACA }}
                >
                  <PainelSeguranca numeroRisco="33" numeroOnu="1203" />
                  <Text className="text-sm" style={{ color: COR_TEXTO_CLARO }}>
                    Exemplo: risco 33 (líquido muito inflamável) · ONU 1203
                    (gasolina).
                  </Text>
                </View>
              ) : null}

              {/* Caixa "Macete de Prova". O fundo amarelo e o texto escuro são
                  fixos (estilo inline) para manter contraste também no Modo Noite. */}
              {card.macete ? (
                <View
                  className="flex-row gap-3 rounded-xl p-4"
                  style={{ backgroundColor: COR_MACETE }}
                >
                  <Ionicons name="bulb" color="#CA8A04" size={22} />
                  <View className="flex-1 gap-1">
                    <Text
                      className="text-sm font-bold"
                      style={{ color: COR_TEXTO_ESCURO }}
                    >
                      Macete de Prova
                    </Text>
                    <Text
                      className="text-base leading-6"
                      style={{ color: COR_TEXTO_ESCURO }}
                    >
                      {card.macete}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* Enviar no WhatsApp: discreto, no rodapé de cada card. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Enviar no WhatsApp"
                disabled={compartilhando}
                onPress={() => compartilharCard(idx)}
                className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border px-4 py-2 active:opacity-90"
                style={{
                  backgroundColor: colors.bg,
                  borderColor: colors.border,
                }}
              >
                {compartilhando && indiceCompartilhando === idx ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <Ionicons name="logo-whatsapp" color="#16A34A" size={18} />
                )}
                <Text
                  className="text-sm font-bold"
                  style={{ color: colors.text }}
                >
                  {compartilhando && indiceCompartilhando === idx
                    ? 'Gerando imagem…'
                    : 'Enviar no WhatsApp'}
                </Text>
              </Pressable>

              {/* Alvo de captura fora da tela para este card. */}
              <View
                style={{ position: 'absolute', left: -9999, top: 0 }}
                pointerEvents="none"
              >
                <GuiaShareCard
                  ref={(instancia) => {
                    cardRefs.current[idx] = instancia;
                  }}
                  titulo={card.titulo}
                  bullets={card.bullets}
                  macete={card.macete}
                  modulo={modulo.titulo}
                  painel={
                    exemploNestecard
                      ? { numeroRisco: '33', numeroOnu: '1203' }
                      : undefined
                  }
                />
              </View>
            </View>
          );
        })}

        {/* Convite suave de conversão: aparece após o Card 1 na degustação. */}
        {degustacao && cardsRestantes > 0 ? (
          <View
            className="gap-3 rounded-2xl border-2 p-5"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.accent,
            }}
          >
            <View className="flex-row items-center gap-3">
              <Ionicons name="bulb" color={colors.accent} size={24} />
              <Text
                className="flex-1 text-base font-bold"
                style={{ color: colors.text }}
              >
                Mais {cardsRestantes} cards de macetes neste guia
              </Text>
            </View>
            <Text
              className="text-sm leading-5"
              style={{ color: colors.textSecondary }}
            >
              Libere o Guia Rápido completo e estude todos os macetes de prova
              deste módulo.
            </Text>
            <PrimaryButton
              rotulo="Liberar Acesso Completo — R$ 19,90"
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
            className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl px-6"
            style={
              lido
                ? { backgroundColor: colors.success }
                : {
                    borderWidth: 2,
                    borderColor: colors.success,
                    backgroundColor: colors.surface,
                  }
            }
          >
            <Ionicons
              name={lido ? 'checkmark-circle' : 'checkmark'}
              color={lido ? '#FFFFFF' : colors.success}
              size={22}
            />
            <Text
              className="text-base font-bold"
              style={{ color: lido ? '#FFFFFF' : colors.success }}
            >
              {lido ? 'Guia marcado como lido' : 'Marcar guia como lido ✓'}
            </Text>
          </Pressable>

          {modulo.materiaRelacionada ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Treinar questões dessa matéria"
              onPress={treinarMateria}
              className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl px-6 active:opacity-90"
              style={{ backgroundColor: colors.accent }}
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
