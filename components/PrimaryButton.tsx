import { Pressable, Text } from 'react-native';
import type { ReactNode } from 'react';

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

// Classes de fundo por variante. Alto contraste para uso ao ar livre.
const FUNDO: Record<Variante, string> = {
  primario: 'bg-brand active:bg-brand-dark',
  secundario: 'bg-surface border-2 border-brand active:bg-surface-muted',
  perigo: 'bg-danger active:bg-danger-dark',
};

const TEXTO: Record<Variante, string> = {
  primario: 'text-white',
  secundario: 'text-brand',
  perigo: 'text-white',
};

/**
 * Botão grande e de alto contraste, com alvo de toque de pelo menos 56px
 * para facilitar o uso por motoristas. Todo texto em pt-BR.
 */
export function PrimaryButton({
  rotulo,
  onPress,
  variante = 'primario',
  desabilitado = false,
  icone,
}: PrimaryButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      className={`min-h-[56px] w-full flex-row items-center justify-center gap-2 rounded-2xl px-6 py-4 ${
        FUNDO[variante]
      } ${desabilitado ? 'opacity-50' : ''}`}
    >
      {icone}
      <Text className={`text-center text-lg font-bold ${TEXTO[variante]}`}>
        {rotulo}
      </Text>
    </Pressable>
  );
}
