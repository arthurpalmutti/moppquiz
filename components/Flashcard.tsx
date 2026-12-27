import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, View } from 'react-native';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import { RotuloRisco } from '@/components/placas/RotuloRisco';
import {
  DESAFIO_SINAIS_PADRAO,
  DesafioShareCard,
  type DesafioPlaca,
  type ShareCardRef,
} from '@/components/share/DesafioShareCard';
import { useCompartilharImagem } from '@/lib/share';
import { isPlacaMemorizada, togglePlacaMemorizada } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import type { Placa } from '@/types';

// Fundo claro forçado do contêiner da placa (ver nota de contraste acima).
const COR_FUNDO_PLACA = '#F8FAFC';

type FlashcardProps = {
  /** Placa exibida no cartão. */
  placa: Placa;
  /** Se verdadeiro, a placa está bloqueada (conteúdo do Acesso Completo). */
  bloqueada?: boolean;
  /** Ação ao tocar numa placa bloqueada (abre o paywall). */
  onBloqueada?: () => void;
  /** Avisa o pai quando o estado de "memorizada" muda (para atualizar a barra). */
  onMemorizadaChange?: () => void;
};

/**
 * Cartão de estudo com placa em vetor que vira ao toque.
 *
 * Frente: SVG da placa (RotuloRisco para tipo 'rotulo', PainelSeguranca para
 * tipo 'painel') + a dica "Toque no cartão para ver o significado".
 * Verso: nome, exemplos de carga (rótulo) ou número de risco/ONU (painel), o que
 * fazer em emergência (rótulo) e um botão "Já domino esse ✓" que persiste em
 * AsyncStorage via togglePlacaMemorizada.
 *
 * Placas bloqueadas exibem a placa esmaecida com um cadeado discreto e, ao
 * toque, chamam `onBloqueada` em vez de virar (nunca exibem a palavra 'PRO').
 *
 * CONTRASTE NO MODO NOITE: a placa (SVG/PNG) é sempre renderizada dentro de um
 * contêiner de fundo claro neutro (#F8FAFC) aplicado via estilo inline, que NÃO
 * acompanha o tema, para que placas de fundo branco (classes 2.3, 6.1, 6.2, 8,
 * 9) e o painel laranja nunca percam contraste no escuro.
 *
 * Renderiza exatamente uma face (frente, verso ou bloqueada) no fluxo normal, com
 * altura mínima de 260 que cresce com o conteúdo (sem altura fixa, sem recorte e
 * sem sobreposição absoluta entre faces), de modo que o conteúdo mais alto do
 * verso — incluindo o botão de dominar — nunca é cortado. A troca de face usa um
 * fade suave de opacidade (Animated, useNativeDriver) em vez de uma troca abrupta.
 */
export function Flashcard({
  placa,
  bloqueada = false,
  onBloqueada,
  onMemorizadaChange,
}: FlashcardProps) {
  const { colors, isDark } = useTheme();
  const [virada, setVirada] = useState(false);
  const [memorizada, setMemorizada] = useState(false);
  const [opacidade] = useState(() => new Animated.Value(1));

  // Compartilhamento do desafio (WhatsApp) a partir desta placa. O alvo de
  // captura fica fora da tela; só é montado em cartões desbloqueados.
  const desafioRef = useRef<ShareCardRef>(null);
  const { compartilhando, compartilhar } = useCompartilharImagem();

  // Descritor da placa para o card de desafio: classe para 'rotulo',
  // numeroRisco+numeroOnu para 'painel'. Nunca inclui nome/significado.
  const desafioPlaca: DesafioPlaca =
    placa.tipo === 'rotulo'
      ? { tipo: 'rotulo', classe: placa.classe }
      : {
          tipo: 'painel',
          numeroRisco: placa.numeroRisco,
          numeroOnu: placa.numeroOnu,
        };

  // Fade suave sempre que a face trocar (frente <-> verso), sem desmontar o layout.
  useEffect(() => {
    opacidade.setValue(0);
    const anim = Animated.timing(opacidade, {
      toValue: 1,
      duration: 150,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [virada, opacidade]);

  // Carrega o estado persistido de "memorizada" ao montar / trocar de placa.
  useEffect(() => {
    let ativo = true;
    isPlacaMemorizada(placa.id).then((valor) => {
      if (ativo) {
        setMemorizada(valor);
      }
    });
    return () => {
      ativo = false;
    };
  }, [placa.id]);

  const aoTocar = () => {
    if (bloqueada) {
      onBloqueada?.();
      return;
    }
    setVirada((v) => !v);
  };

  const aoDecorar = async () => {
    const novo = await togglePlacaMemorizada(placa.id);
    setMemorizada(novo);
    onMemorizadaChange?.();
  };

  // Renderiza o SVG da placa conforme o tipo, sempre dentro de um contêiner de
  // fundo claro neutro (#F8FAFC) via estilo inline, que não acompanha o tema —
  // garante contraste das placas de fundo branco e do painel no Modo Noite.
  const svg = (
    <View
      style={[
        { backgroundColor: COR_FUNDO_PLACA, borderRadius: 16, padding: 12 },
        bloqueada ? { opacity: 0.25 } : null,
      ]}
    >
      {placa.tipo === 'rotulo' ? (
        <RotuloRisco classe={placa.classe} tamanho={150} />
      ) : (
        <PainelSeguranca
          numeroRisco={placa.numeroRisco}
          numeroOnu={placa.numeroOnu}
          tamanho={170}
        />
      )}
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        bloqueada
          ? `Placa bloqueada: ${placa.nome}. Toque para liberar o acesso completo.`
          : virada
            ? `${placa.nome}. Toque para voltar.`
            : `${placa.nome}. Toque para ver o significado.`
      }
      onPress={aoTocar}
      style={{
        minHeight: 260,
        backgroundColor: colors.surface,
        borderColor: colors.border,
      }}
      className="rounded-2xl border-2 active:opacity-90"
    >
      <Animated.View style={{ flex: 1, opacity: opacidade }}>
        {bloqueada ? (
          <View className="flex-1 items-center justify-center gap-3 px-4 py-6">
            <View className="items-center justify-center">
              {svg}
              {/* Cadeado discreto sobreposto à placa esmaecida. */}
              <View className="absolute">
                <Ionicons name="lock-closed" color="#475569" size={34} />
              </View>
            </View>
            <View
              className="rounded-full px-3 py-1"
              style={{
                backgroundColor: isDark
                  ? 'rgba(245,158,11,0.15)'
                  : 'rgba(217,119,6,0.15)',
              }}
            >
              <Text
                className="text-xs font-bold"
                style={{ color: colors.warn }}
              >
                COMPLETO
              </Text>
            </View>
            <Text
              className="text-center text-sm"
              style={{ color: colors.textSecondary }}
            >
              Libere o acesso completo para ver esta placa
            </Text>
          </View>
        ) : virada ? (
          <View className="gap-2 px-4 py-5">
            <Text
              className="text-lg font-bold"
              style={{ color: colors.text }}
            >
              {placa.nome}
            </Text>

            {placa.tipo === 'rotulo' ? (
              <>
                <Text
                  className="text-sm font-semibold"
                  style={{ color: colors.textSecondary }}
                >
                  Classe {placa.classe}
                </Text>
                <Text className="text-sm" style={{ color: colors.text }}>
                  {placa.risco}
                </Text>
                <View className="mt-1 gap-1">
                  <Text
                    className="text-xs font-bold uppercase"
                    style={{ color: colors.textSecondary }}
                  >
                    Exemplos de carga
                  </Text>
                  <Text className="text-sm" style={{ color: colors.text }}>
                    {placa.exemplos}
                  </Text>
                </View>
                <View className="mt-1 gap-1">
                  <Text
                    className="text-xs font-bold uppercase"
                    style={{ color: colors.textSecondary }}
                  >
                    O que fazer
                  </Text>
                  <Text className="text-sm" style={{ color: colors.text }}>
                    {placa.emergencia}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <Text
                  className="text-sm font-semibold"
                  style={{ color: colors.textSecondary }}
                >
                  Risco {placa.numeroRisco} · ONU {placa.numeroOnu}
                </Text>
                <Text className="text-sm" style={{ color: colors.text }}>
                  {placa.risco}
                </Text>
              </>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                memorizada
                  ? 'Placa já dominada. Toque para desmarcar.'
                  : 'Marcar placa como dominada.'
              }
              onPress={aoDecorar}
              className="mt-2 min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl px-4 py-3"
              style={
                memorizada
                  ? { backgroundColor: colors.success }
                  : {
                      borderWidth: 2,
                      borderColor: colors.success,
                      backgroundColor: colors.surface,
                    }
              }
            >
              <Ionicons
                name={memorizada ? 'checkmark-circle' : 'ellipse-outline'}
                color={memorizada ? '#FFFFFF' : colors.success}
                size={20}
              />
              <Text
                className="text-base font-bold"
                style={{ color: memorizada ? '#FFFFFF' : colors.success }}
              >
                {memorizada ? 'Você domina ✓' : 'Já domino esse ✓'}
              </Text>
            </Pressable>

            {/* Desafiar no WhatsApp: discreto, no verso. Compartilha só a placa
                (sem nome/significado) com a frase genérica da aba Sinais. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Desafiar no WhatsApp"
              disabled={compartilhando}
              onPress={() =>
                compartilhar(desafioRef, {
                  dialogTitle: 'Desafiar no WhatsApp',
                })
              }
              className="mt-1 min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border px-4 py-2 active:opacity-90"
              style={{
                borderColor: colors.border,
                backgroundColor: colors.surface,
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
          </View>
        ) : (
          <View className="flex-1 items-center justify-center gap-3 px-4 py-6">
            {svg}
            <View className="mt-1 flex-row items-center gap-1">
              <Ionicons name="sync" color={colors.textSecondary} size={14} />
              <Text
                className="text-xs"
                style={{ color: colors.textSecondary }}
              >
                Toque no cartão para ver o significado
              </Text>
            </View>
            {memorizada ? (
              <View className="flex-row items-center gap-1">
                <Ionicons
                  name="checkmark-circle"
                  color={colors.success}
                  size={14}
                />
                <Text
                  className="text-xs font-semibold"
                  style={{ color: colors.success }}
                >
                  Você domina
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </Animated.View>

      {/* Alvo de captura fora da tela, só em cartões desbloqueados. */}
      {!bloqueada ? (
        <View
          style={{ position: 'absolute', left: -9999, top: 0 }}
          pointerEvents="none"
        >
          <DesafioShareCard
            ref={desafioRef}
            placa={desafioPlaca}
            desafio={DESAFIO_SINAIS_PADRAO}
          />
        </View>
      ) : null}
    </Pressable>
  );
}
