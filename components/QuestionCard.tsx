import { Text, View } from 'react-native';

import { OptionButton } from '@/components/OptionButton';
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
 * Texto em pt-BR, estilizado com NativeWind.
 */
export function QuestionCard({
  questao,
  escolhaIndex,
  onEscolher,
}: QuestionCardProps) {
  const respondida = escolhaIndex !== null;

  return (
    <View className="gap-4">
      <Text className="text-xl font-bold leading-7 text-ink dark:text-ink-darkmode">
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
        <View className="gap-1 rounded-2xl bg-card p-4 dark:bg-card-dark">
          <Text className="text-base font-bold text-ink dark:text-ink-darkmode">
            Explicação
          </Text>
          <Text className="text-base leading-6 text-inkMuted dark:text-inkMuted-dark">
            {questao.explicacao}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
