// Cartão de progresso por módulo, compartilhado entre a Home (Painel de Bordo)
// e a tela de Simulados ('Por Matéria').
//
// Layout obrigatório de 2 camadas (seção 4.1 do spec) para eliminar o overflow
// horizontal em telas estreitas (360px). NUNCA coloca título + tag + percentual
// na mesma linha:
//   TOPO  = quadrado colorido 44x44 (ícone do módulo) + bloco de texto
//           `flex-1 min-w-0` (título com até 2 linhas, nunca truncar-e-empurrar,
//           + subtítulo curto).
//   MEIO  = barra de progresso ocupando 100% da largura.
//   BASE  = `flex-row items-center justify-between gap-2` com percentual +
//           contagem à esquerda ('25% · 57 perguntas') e a tag discreta à
//           direita ('3 grátis' / 'Grátis'), ou SEM tag quando isPro.

import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/lib/theme';
import type { Materia } from '@/types';

// Ícone Ionicons + cor de fundo do quadrado por matéria (sem lucide).
const VISUAL_MATERIA: Record<
  Materia,
  { icone: ComponentProps<typeof Ionicons>['name']; fundo: string }
> = {
  legislacao: { icone: 'document-text', fundo: '#2563EB' },
  direcao_defensiva: { icone: 'shield-checkmark', fundo: '#16A34A' },
  produtos_perigosos: { icone: 'warning', fundo: '#EA580C' },
  prevencao_incendio: { icone: 'flame', fundo: '#DC2626' },
};

export type ModuloCardProps = {
  // Matéria do módulo (define ícone/cor do quadrado).
  materia: Materia;
  // Título do módulo (ex.: 'Movimentação de Produtos Perigosos').
  titulo: string;
  // Subtítulo curto de apoio (ex.: 'Toque para treinar').
  subtitulo: string;
  // Percentual de acerto 0..100. Quando respondidas === 0, mostra '—'.
  percentual: number;
  // Quantidade de questões respondidas (para decidir entre '%' e '—').
  respondidas: number;
  // Total de questões no módulo (ex.: '57 perguntas').
  total: number;
  // Tag discreta à direita da base ('3 grátis' / 'Grátis'). Ausente => sem tag.
  tag?: string;
  // Ação ao tocar o cartão.
  onPress: () => void;
};

export function ModuloCard({
  materia,
  titulo,
  subtitulo,
  percentual,
  respondidas,
  total,
  tag,
  onPress,
}: ModuloCardProps) {
  const { colors, isDark } = useTheme();
  const visual = VISUAL_MATERIA[materia];
  const pct = Math.max(0, Math.min(100, Math.round(percentual)));
  const rotuloPct = respondidas > 0 ? `${pct}%` : '—';

  // Fundo suave da tag (antes `bg-safe/10`): verde do tema a ~12% de opacidade.
  const tagFundo = isDark ? 'rgba(34,197,94,0.12)' : 'rgba(22,163,74,0.1)';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      className="gap-3 rounded-2xl border p-4 active:opacity-80"
      style={{ backgroundColor: colors.surface, borderColor: colors.border }}
    >
      {/* TOPO: quadrado 44x44 + bloco de texto flex-1 min-w-0. */}
      <View className="flex-row items-center gap-3">
        <View
          className="h-11 w-11 items-center justify-center rounded-xl"
          style={{ backgroundColor: visual.fundo }}
        >
          <Ionicons name={visual.icone} color="#FFFFFF" size={24} />
        </View>
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={2}
            className="text-base font-bold"
            style={{ color: colors.text }}
          >
            {titulo}
          </Text>
          <Text
            numberOfLines={1}
            className="text-sm"
            style={{ color: colors.textSecondary }}
          >
            {subtitulo}
          </Text>
        </View>
      </View>

      {/* MEIO: barra de progresso 100% largura. */}
      <View
        className="h-2 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: colors.border }}
      >
        <View
          className="h-full rounded-full"
          style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: colors.accent }}
        />
      </View>

      {/* BASE: percentual+contagem à esquerda, tag discreta à direita. */}
      <View className="flex-row items-center justify-between gap-2">
        <Text
          numberOfLines={1}
          className="flex-1 text-sm"
          style={{ color: colors.textSecondary }}
        >
          {rotuloPct} · {total} perguntas
        </Text>
        {tag ? (
          <View
            className="shrink-0 rounded-full px-3 py-1"
            style={{ backgroundColor: tagFundo }}
          >
            <Text
              className="text-xs font-bold"
              style={{ color: colors.success }}
            >
              {tag}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
