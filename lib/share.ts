// Compartilhamento de imagem 100% offline (WhatsApp / Status).
//
// Captura uma view fora da tela com react-native-view-shot (captureRef) e abre
// a folha de compartilhamento nativa com expo-sharing. Nenhuma rede é usada: a
// captura é um arquivo temporário local e o Sharing.shareAsync entrega esse
// arquivo ao app escolhido pelo usuário.
//
// APIs confirmadas contra o código instalado (AGENTS.md: não confiar em
// memória):
//   - react-native-view-shot 6.1.1: `captureRef(view, options)` ->
//     Promise<string> (uri). options = { format, quality, result, width,
//     height, ... }. NÃO existe a opção `pixelRatio` nesta versão, então os
//     cards são renderizados já em alta resolução nativa.
//   - expo-sharing 58.0.25: `isAvailableAsync(): Promise<boolean>` e
//     `shareAsync(url: string, options?: { mimeType?, dialogTitle?, ... })`.

import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import type { ShareCardRef } from '@/components/share/DesafioShareCard';

type OpcoesCompartilhar = {
  /** Título do diálogo nativo de compartilhamento. */
  dialogTitle?: string;
};

/**
 * Captura a view referenciada e abre a folha de compartilhamento.
 *
 * Toda a operação é embrulhada em try/catch: um cancelamento do usuário ou
 * qualquer erro NUNCA derruba o app. Quando o compartilhamento não está
 * disponível (web/simulador sem suporte), mostra um Alert amigável.
 */
export async function compartilharView(
  ref: React.RefObject<ShareCardRef | null>,
  opcoes: OpcoesCompartilhar = {},
): Promise<void> {
  try {
    const alvo = ref.current;
    if (!alvo) {
      return;
    }

    const uri = await captureRef(ref, {
      format: 'png',
      quality: 1,
      result: 'tmpfile',
    });

    const disponivel = await Sharing.isAvailableAsync();
    if (!disponivel) {
      Alert.alert(
        'Compartilhamento indisponível',
        'Não foi possível abrir o compartilhamento neste dispositivo.',
      );
      return;
    }

    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      dialogTitle: opcoes.dialogTitle ?? 'Compartilhar',
    });
  } catch {
    // Cancelamento do usuário ou falha de captura/compartilhamento: silencioso.
    // O fluxo jamais deve quebrar por conta de um compartilhamento.
  }
}

/**
 * Hook de conveniência para botões de compartilhar: expõe uma flag de
 * carregamento e uma função que captura+compartilha a view referenciada,
 * evitando toques repetidos durante a captura.
 */
export function useCompartilharImagem() {
  const [compartilhando, setCompartilhando] = useState(false);
  const emAndamento = useRef(false);

  const compartilhar = useCallback(
    async (
      ref: React.RefObject<ShareCardRef | null>,
      opcoes?: OpcoesCompartilhar,
    ) => {
      if (emAndamento.current) {
        return;
      }
      emAndamento.current = true;
      setCompartilhando(true);
      try {
        await compartilharView(ref, opcoes);
      } finally {
        emAndamento.current = false;
        setCompartilhando(false);
      }
    },
    [],
  );

  return { compartilhando, compartilhar };
}
