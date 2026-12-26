import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Placa } from '@/types';

type FlashcardProps = {
  /** Placa exibida no cartão. */
  placa: Placa;
  /** Se verdadeiro, a placa está bloqueada (conteúdo Pro). */
  bloqueada?: boolean;
  /** Ação ao tocar numa placa bloqueada (abre o paywall). */
  onBloqueada?: () => void;
};

/**
 * Cartão de estudo (flashcard) que vira ao toque.
 *
 * Frente: classe + nome + "Toque para virar".
 * Verso: nome, classe, risco e, quando houver, o número ONU.
 *
 * Placas bloqueadas (Pro) exibem um cadeado e, ao toque, chamam `onBloqueada`
 * em vez de virar. Usa um simples estado de toggle para o flip (sem animação)
 * para manter o layout de alto contraste e previsível.
 */
export function Flashcard({ placa, bloqueada = false, onBloqueada }: FlashcardProps) {
  const [virada, setVirada] = useState(false);

  const aoTocar = () => {
    if (bloqueada) {
      onBloqueada?.();
      return;
    }
    setVirada((v) => !v);
  };

  const corBarra = placa.cor ?? '#1D4ED8';

  // Identificador exibido na frente/cadeado: a classe (rótulo) ou o número ONU
  // (painel). O número ONU só existe no painel; no rótulo fica indefinido.
  const identificador =
    placa.tipo === 'rotulo' ? `Classe ${placa.classe}` : `ONU ${placa.numeroOnu}`;
  const numeroOnu = placa.tipo === 'painel' ? placa.numeroOnu : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        bloqueada
          ? `Placa bloqueada: ${placa.nome}. Toque para assinar.`
          : `${placa.nome}. Toque para virar.`
      }
      onPress={aoTocar}
      className="min-h-[160px] overflow-hidden rounded-2xl border-2 border-surface-border bg-surface active:bg-surface-muted"
    >
      <View style={{ height: 8, backgroundColor: corBarra }} />

      {bloqueada ? (
        <View className="flex-1 items-center justify-center gap-2 px-4 py-6">
          <Ionicons name="lock-closed" color="#475569" size={32} />
          <Text className="text-center text-base font-bold text-ink">
            {identificador}
          </Text>
          <View className="rounded-full bg-brand-light px-3 py-1">
            <Text className="text-xs font-bold text-white">PRO</Text>
          </View>
          <Text className="text-center text-xs text-ink-muted">
            Assine para desbloquear
          </Text>
        </View>
      ) : virada ? (
        <View className="flex-1 gap-2 px-4 py-5">
          <Text className="text-lg font-bold text-ink">{placa.nome}</Text>
          <Text className="text-sm font-semibold text-ink-muted">
            {identificador}
          </Text>
          <Text className="text-sm text-ink">Risco: {placa.risco}</Text>
          {numeroOnu ? (
            <Text className="text-sm text-ink">Número ONU: {numeroOnu}</Text>
          ) : null}
        </View>
      ) : (
        <View className="flex-1 items-center justify-center gap-2 px-4 py-6">
          <Text className="text-center text-sm font-semibold text-ink-muted">
            {identificador}
          </Text>
          <Text className="text-center text-xl font-bold text-ink">
            {placa.nome}
          </Text>
          <View className="mt-1 flex-row items-center gap-1">
            <Ionicons name="sync" color="#475569" size={14} />
            <Text className="text-xs text-ink-muted">Toque para virar</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}
