import { View } from 'react-native';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import { RotuloRisco } from '@/components/placas/RotuloRisco';
import type { QuestaoVisual } from '@/types';

type QuestaoVisualCardProps = {
  /** Placa a ser exibida (rótulo de risco ou painel ONU). */
  visual: QuestaoVisual;
  /** Variante compacta para listas de revisão (placa menor). */
  compacto?: boolean;
};

// Cor da borda do cartão (slate-200), conforme a especificação.
const COR_BORDA = '#E2E8F0';

/**
 * Cartão que exibe APENAS a placa da questão (rótulo de risco ou painel ONU),
 * centralizada em um cartão limpo e discreto.
 *
 * REGRA CRÍTICA — não vazar a resposta: este cartão renderiza SOMENTE a imagem
 * da placa. Nunca exibe o nome da classe, o nome do produto, a legenda de risco
 * ou qualquer rótulo em texto que entregue a resposta ao usuário. Os próprios
 * componentes RotuloRisco/PainelSeguranca desenham apenas os códigos oficiais
 * presentes na placa real (número da classe, número de risco e número ONU), que
 * fazem parte da imagem que o usuário precisa interpretar.
 */
export function QuestaoVisualCard({
  visual,
  compacto = false,
}: QuestaoVisualCardProps) {
  return (
    <View
      className="items-center rounded-2xl bg-surface p-5"
      style={{ borderWidth: 1, borderColor: COR_BORDA }}
    >
      {visual.tipo === 'rotulo' ? (
        <RotuloRisco classe={visual.classe} tamanho={compacto ? 72 : 128} />
      ) : (
        <PainelSeguranca
          numeroRisco={visual.numeroRisco}
          numeroOnu={visual.numeroOnu}
          tamanho={compacto ? 120 : 180}
        />
      )}
    </View>
  );
}
