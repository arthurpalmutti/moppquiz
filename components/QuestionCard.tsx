import { Text, View } from 'react-native';

import { OptionButton } from '@/components/OptionButton';
import { useTheme } from '@/lib/theme';
import type { Questao } from '@/types';

type QuestionCardProps = {
  /** A questão a ser exibida. */
  questao: Questao;
  /** Índice escolhido pelo usuário, ou null se ainda não respondeu. */
  escolhaIndex: number | null;
  /** Dispara quando o usuário escolhe uma alternativa. */
  onEscolher: (index: number) => void;
};

// Letras indicadoras das alternativas (A, B, C, D...).
const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Cartão de uma questão: enunciado + alternativas grandes e tappáveis.
 * Após responder, revela a explicação e o feedback de cor das alternativas.
 * Texto em pt-BR. Cores vêm de useTheme() (re-renderiza ao alternar o tema).
 */
export function QuestionCard({
  questao,
  escolhaIndex,
  onEscolher,
}: QuestionCardProps) {
  const { colors } = useTheme();
  const respondida = escolhaIndex !== null;

  return (
    <View className="gap-4">
      <Text
        className="text-xl font-bold leading-7"
        style={{ color: colors.text }}
      >
        {questao.enunciado}
      </Text>

      <View className="gap-3">
        {questao.alternativas.map((alternativa, index) => (
          <OptionButton
            key={`${questao.id}-${index}`}
            letra={LETRAS[index] ?? String(index + 1)}
            texto={alternativa}
            respondida={respondida}
            correta={index === questao.corretaIndex}
            escolhida={index === escolhaIndex}
            onPress={() => onEscolher(index)}
          />
        ))}
      </View>

      {respondida ? (
        <View
          className="gap-1 rounded-2xl p-4"
          style={{ backgroundColor: colors.surface }}
        >
          <Text
            className="text-base font-bold"
            style={{ color: colors.text }}
          >
            Explicação
          </Text>
          <Text
            className="text-base leading-6"
            style={{ color: colors.textSecondary }}
          >
            {questao.explicacao}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
