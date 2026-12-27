import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/lib/theme';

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
 * Cores vêm de useTheme() (re-renderiza ao alternar o tema).
 */
export function OptionButton({
  texto,
  letra,
  onPress,
  respondida,
  correta,
  escolhida,
}: OptionButtonProps) {
  const { colors } = useTheme();

  // Define as cores conforme o estado pós-resposta.
  let containerBg = colors.surface;
  let containerBorder = colors.border;
  let letraFundo = colors.bg;
  let letraTexto = colors.text;
  let textoCor = colors.text;

  if (respondida) {
    if (correta) {
      containerBg = colors.success;
      containerBorder = colors.success;
      letraFundo = 'rgba(255,255,255,0.25)';
      letraTexto = '#FFFFFF';
      textoCor = '#FFFFFF';
    } else if (escolhida) {
      containerBg = colors.danger;
      containerBorder = colors.danger;
      letraFundo = 'rgba(255,255,255,0.25)';
      letraTexto = '#FFFFFF';
      textoCor = '#FFFFFF';
    } else {
      containerBg = colors.surface;
      containerBorder = colors.border;
      textoCor = colors.textSecondary;
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Alternativa ${letra}: ${texto}`}
      accessibilityState={{ disabled: respondida, selected: escolhida }}
      disabled={respondida}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-3 rounded-2xl border-2 px-4 py-3"
      style={{ backgroundColor: containerBg, borderColor: containerBorder }}
    >
      <View
        className="h-9 w-9 items-center justify-center rounded-full"
        style={{ backgroundColor: letraFundo }}
      >
        <Text className="text-base font-bold" style={{ color: letraTexto }}>
          {letra}
        </Text>
      </View>
      <Text
        className="flex-1 text-base font-medium"
        style={{ color: textoCor }}
      >
        {texto}
      </Text>
    </Pressable>
  );
}
