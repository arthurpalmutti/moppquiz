import { Pressable, Text, View } from 'react-native';

type OptionButtonProps = {
  /** Texto da alternativa. */
  texto: string;
  /** Letra indicadora (A, B, C...). */
  letra: string;
  /** Ação ao tocar. */
  onPress: () => void;
  /** A questão já foi respondida (trava a escolha e mostra o gabarito). */
  respondida: boolean;
  /** Esta alternativa é a correta. */
  correta: boolean;
  /** Esta alternativa foi a escolhida pelo usuário. */
  escolhida: boolean;
};

/**
 * Alternativa grande e tappável de uma questão.
 * Após responder, mostra feedback de cor: verde para a correta e vermelho
 * para a escolha errada do usuário. Alto contraste, texto em pt-BR.
 */
export function OptionButton({
  texto,
  letra,
  onPress,
  respondida,
  correta,
  escolhida,
}: OptionButtonProps) {
  // Define as classes de cor conforme o estado pós-resposta.
  let containerCor =
    'bg-card border-cardBorder dark:bg-card-dark dark:border-cardBorder-dark';
  let letraFundo = 'bg-canvas dark:bg-canvas-dark';
  let letraTexto = 'text-ink dark:text-ink-darkmode';
  let textoCor = 'text-ink dark:text-ink-darkmode';

  if (respondida) {
    if (correta) {
      containerCor = 'bg-safe border-safe dark:bg-safe-dark dark:border-safe-dark';
      letraFundo = 'bg-white/25';
      letraTexto = 'text-white';
      textoCor = 'text-white';
    } else if (escolhida) {
      containerCor = 'bg-risk border-risk dark:bg-risk-dark dark:border-risk-dark';
      letraFundo = 'bg-white/25';
      letraTexto = 'text-white';
      textoCor = 'text-white';
    } else {
      containerCor =
        'bg-card border-cardBorder dark:bg-card-dark dark:border-cardBorder-dark';
      textoCor = 'text-inkMuted dark:text-inkMuted-dark';
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Alternativa ${letra}: ${texto}`}
      accessibilityState={{ disabled: respondida, selected: escolhida }}
      disabled={respondida}
      onPress={onPress}
      className={`min-h-[56px] flex-row items-center gap-3 rounded-2xl border-2 px-4 py-3 ${containerCor}`}
    >
      <View
        className={`h-9 w-9 items-center justify-center rounded-full ${letraFundo}`}
      >
        <Text className={`text-base font-bold ${letraTexto}`}>{letra}</Text>
      </View>
      <Text className={`flex-1 text-base font-medium ${textoCor}`}>{texto}</Text>
    </Pressable>
  );
}
