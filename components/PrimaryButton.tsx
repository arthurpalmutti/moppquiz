import { Pressable, Text } from 'react-native';
import type { ReactNode } from 'react';

import { useTheme } from '@/lib/theme';

type Variante = 'primario' | 'secundario' | 'perigo';

type PrimaryButtonProps = {
  /** Texto exibido no botão. */
  rotulo: string;
  /** Ação ao tocar. */
  onPress: () => void;
  /** Estilo visual do botão. */
  variante?: Variante;
  /** Desabilita o toque e reduz o contraste. */
  desabilitado?: boolean;
  /** Ícone opcional renderizado antes do rótulo. */
  icone?: ReactNode;
};

/**
 * Botão grande e de alto contraste, com alvo de toque de pelo menos 56px
 * para facilitar o uso por motoristas. Todo texto em pt-BR. As cores vêm de
 * useTheme() (re-renderiza ao alternar o tema).
 */
export function PrimaryButton({
  rotulo,
  onPress,
  variante = 'primario',
  desabilitado = false,
  icone,
}: PrimaryButtonProps) {
  const { colors } = useTheme();

  // Fundo/borda/texto por variante, de alto contraste para uso ao ar livre.
  const estiloContainer =
    variante === 'primario'
      ? { backgroundColor: colors.accent }
      : variante === 'perigo'
        ? { backgroundColor: colors.danger }
        : {
            backgroundColor: colors.surface,
            borderWidth: 2,
            borderColor: colors.accent,
          };

  const corTexto = variante === 'secundario' ? colors.accent : '#FFFFFF';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={estiloContainer}
      className={`min-h-[56px] w-full flex-row items-center justify-center gap-2 rounded-2xl px-6 py-4 active:opacity-90 ${
        desabilitado ? 'opacity-50' : ''
      }`}
    >
      {icone}
      <Text
        className="text-center text-lg font-bold"
        style={{ color: corTexto }}
      >
        {rotulo}
      </Text>
    </Pressable>
  );
}
