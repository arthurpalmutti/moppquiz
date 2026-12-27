import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { PaywallContext } from '@/components/PaywallProvider';
import { FONTE_TITULO } from '@/src/app/_layout';
import { QUESTOES } from '@/lib/questoes';
import {
  PRODUTO_DESCRICAO,
  PRODUTO_PRECO,
  PRODUTO_SELO,
} from '@/lib/purchases';
import { useTheme } from '@/lib/theme';

type PaywallModalProps = {
  /** Controla a visibilidade do modal. */
  visivel: boolean;
  /** Contexto de origem, usado para o título personalizado. */
  contexto: PaywallContext;
  /** Fecha o modal. */
  aoFechar: () => void;
  /**
   * Inicia a compra do acesso completo (pagamento único). O nome do
   * identificador vem do pacote de loja; não é texto exibido ao usuário.
   */
  comprarPasse90dias: () => Promise<void>;
  /** Restaura compras anteriores. Retorna true se liberou o acesso. */
  restaurar: () => Promise<boolean>;
};

// Título por contexto de origem. Cada entrada fala direto da dor/ganho daquele
// ponto do app para maximizar conversão.
const TITULOS: Record<PaywallContext, string> = {
  produtos_perigosos: 'Domine Produtos Perigosos (o que mais reprova)',
  revisao_erros: 'Zere seus erros antes do dia da prova',
  placas: 'Domine a Sinalização e Placas ONU',
  guia: 'Libere o Guia Rápido com todos os macetes',
  prova_completa: 'Faça provas completas de 30 questões sem limites',
  materia: 'Desbloqueie os 4 módulos oficiais do MOPP',
  default: 'Não vá para a prova do MOPP no escuro',
};

// Exatamente 3 benefícios escaneáveis: ícone + texto. A contagem de perguntas
// é dinâmica (QUESTOES.length) para acompanhar a expansão do banco.
const BENEFICIOS: {
  icone: React.ComponentProps<typeof Ionicons>['name'];
  texto: string;
}[] = [
  {
    icone: 'documents',
    texto: `+${QUESTOES.length} perguntas comentadas nos 4 módulos oficiais (Res. 1.020/2025)`,
  },
  {
    icone: 'grid',
    texto: 'Todos os rótulos de risco e placas ONU para não errar na prova',
  },
  {
    icone: 'refresh-circle',
    texto:
      'Guia Rápido + Refazer só meus erros para treinar direto onde você trava',
  },
];

/**
 * Modal de acesso premium (paywall). Layout de alta conversão:
 * X sempre visível, título contextual em Oswald, 3 benefícios com contagem
 * dinâmica, selo "ACEITA PIX NA HORA · SEM MENSALIDADE" acima do preço,
 * bloco de preço de pagamento único DEFINITIVO, CTA "Liberar Acesso Completo"
 * em Laranja MOPP (minHeight 54), microtexto de compra segura e rodapé com
 * "Restaurar compra". Temático para o Modo Noite. Todo texto em pt-BR.
 * A compra é 100% via loja/RevenueCat — não há chave PIX/checkout externo.
 */
export function PaywallModal({
  visivel,
  contexto,
  aoFechar,
  comprarPasse90dias,
  restaurar,
}: PaywallModalProps) {
  const [processando, setProcessando] = useState(false);
  const { colors } = useTheme();

  const liberarAcesso = async () => {
    if (processando) {
      return;
    }
    setProcessando(true);
    try {
      await comprarPasse90dias();
      Alert.alert('Tudo certo!', 'Seu acesso completo foi liberado.');
      aoFechar();
    } catch {
      Alert.alert(
        'Não foi possível concluir',
        'A compra não foi finalizada. Tente novamente.',
      );
    } finally {
      setProcessando(false);
    }
  };

  const restaurarCompra = async () => {
    if (processando) {
      return;
    }
    setProcessando(true);
    try {
      const ok = await restaurar();
      if (ok) {
        Alert.alert('Compra restaurada', 'Seu acesso completo foi recuperado.');
        aoFechar();
      } else {
        Alert.alert(
          'Nenhuma compra encontrada',
          'Não encontramos uma compra para restaurar.',
        );
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível restaurar a compra.');
    } finally {
      setProcessando(false);
    }
  };

  return (
    <Modal
      visible={visivel}
      animationType="slide"
      transparent
      onRequestClose={aoFechar}
    >
      <View className="flex-1 justify-end bg-black/50">
        <SafeAreaView
          edges={['bottom']}
          className="gap-5 rounded-t-3xl px-5 pb-8 pt-5"
          style={{ backgroundColor: colors.surface }}
        >
          {/* (1) X sempre visível no topo direito. */}
          <View className="flex-row items-start justify-between">
            <Text
              className="flex-1 pr-3 text-2xl leading-7"
              style={{ fontFamily: FONTE_TITULO, color: colors.text }}
            >
              {TITULOS[contexto]}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={aoFechar}
              className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
              style={{ backgroundColor: colors.bg }}
            >
              <Ionicons name="close" color={colors.text} size={24} />
            </Pressable>
          </View>

          {/* (2) Subtítulo. */}
          <Text
            className="-mt-2 text-base"
            style={{ color: colors.textSecondary }}
          >
            A prova exige preparo real nos 4 módulos e na sinalização ONU.
            Estude o banco completo, offline e sem anúncios.
          </Text>

          {/* (3) Exatamente 3 benefícios, contagem dinâmica de perguntas. */}
          <View className="gap-3">
            {BENEFICIOS.map((beneficio) => (
              <View
                key={beneficio.texto}
                className="flex-row items-center gap-3"
              >
                <Ionicons
                  name={beneficio.icone}
                  color={colors.success}
                  size={24}
                />
                <Text
                  className="flex-1 text-base font-bold"
                  style={{ color: colors.text }}
                >
                  {beneficio.texto}
                </Text>
              </View>
            ))}
          </View>

          {/* (4) Bloco de preço: selo PIX de alto contraste ACIMA do preço,
              pagamento único definitivo. */}
          <View
            className="items-center gap-2 rounded-2xl p-5"
            style={{ backgroundColor: colors.bg }}
          >
            {/* Selo PIX de alto contraste acima do preço/botão. */}
            <View
              className="rounded-full px-4 py-1.5"
              style={{ backgroundColor: colors.success }}
            >
              <Text className="text-xs font-bold tracking-wide text-white">
                ACEITA PIX NA HORA · {PRODUTO_SELO}
              </Text>
            </View>
            <Text
              className="text-4xl font-bold"
              style={{ color: colors.accent }}
            >
              {PRODUTO_PRECO}
            </Text>
            <Text
              className="text-center text-sm font-semibold"
              style={{ color: colors.text }}
            >
              {PRODUTO_DESCRICAO}
            </Text>
            <Text
              className="mt-1 text-center text-sm"
              style={{ color: colors.textSecondary }}
            >
              Mais barato que um PF na estrada — e muito menos que o prejuízo de
              reprovar.
            </Text>
          </View>

          {/* (5) CTA primário: botão grande em Laranja MOPP, minHeight 54. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Liberar Acesso Completo — R$ 19,90"
            accessibilityState={{ disabled: processando }}
            disabled={processando}
            onPress={() => {
              void liberarAcesso();
            }}
            style={{ minHeight: 54, backgroundColor: '#EA580C' }}
            className={`w-full flex-row items-center justify-center gap-2 rounded-2xl px-6 py-4 active:opacity-90 ${
              processando ? 'opacity-50' : ''
            }`}
          >
            <Text className="text-center text-lg font-bold text-white">
              {processando
                ? 'Processando...'
                : 'Liberar Acesso Completo — R$ 19,90'}
            </Text>
          </Pressable>

          {/* (6) Microtexto de compra segura abaixo da CTA. */}
          <View className="-mt-2 gap-1">
            <Text
              className="text-center text-sm"
              style={{ color: colors.textSecondary }}
            >
              Pague no PIX (copia e cola) ou cartão pela loja do seu celular.
              Compra segura e liberada na hora.
            </Text>
            <Text
              className="text-center text-sm font-semibold"
              style={{ color: colors.text }}
            >
              Paga 1 vez só — é seu. Sem mensalidade e sem cobrança automática.
            </Text>
          </View>

          {/* (7) Rodapé: Restaurar compra sempre visível. */}
          <View className="items-center">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Restaurar compra"
              onPress={() => {
                void restaurarCompra();
              }}
              disabled={processando}
              className="min-h-[44px] items-center justify-center px-4 py-2 active:opacity-60"
            >
              <Text
                className="text-base font-bold"
                style={{ color: colors.accent }}
              >
                Restaurar compra
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
