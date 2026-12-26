import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { PaywallContext } from '@/components/PaywallProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import {
  PRODUTO_DESCRICAO,
  PRODUTO_PRECO,
  PRODUTO_SELO,
} from '@/lib/purchases';

type PaywallModalProps = {
  /** Controla a visibilidade do modal. */
  visivel: boolean;
  /** Contexto de origem, usado para o título personalizado. */
  contexto: PaywallContext;
  /** Fecha o modal. */
  aoFechar: () => void;
  /** Inicia a compra do "Passe 90 dias". */
  comprarPasse90dias: () => Promise<void>;
  /** Restaura compras anteriores. Retorna true se liberou o acesso. */
  restaurar: () => Promise<boolean>;
};

// Título por contexto de origem. Cada entrada fala direto da dor/ganho daquele
// ponto do app para maximizar conversão.
const TITULOS: Record<PaywallContext, string> = {
  produtos_perigosos: 'Domine Produtos Perigosos (o que mais reprova)',
  revisao_erros: 'Zere seus erros antes do dia da prova',
  placas: 'Decore todas as 9 classes e painéis ONU',
  guia: 'Libere a Cola Rápida com todos os macetes',
  prova_completa: 'Faça provas completas de 30 questões sem limites',
  materia: 'Desbloqueie todas as 5 matérias do MOPP',
  default: 'Passe na prova do MOPP de primeira',
};

// Exatamente 3 benefícios escaneáveis: ícone + título em negrito + 1 linha.
const BENEFICIOS: {
  icone: React.ComponentProps<typeof Ionicons>['name'];
  texto: string;
}[] = [
  {
    icone: 'documents',
    texto: 'Banco completo comentado nas 5 matérias no formato da prova',
  },
  {
    icone: 'grid',
    texto: 'Todas as 9 classes e painéis ONU em flashcards visuais',
  },
  {
    icone: 'refresh-circle',
    texto: 'Guia Rápido + Modo Revisar Erros para treinar só o que errou',
  },
];

/**
 * Modal de acesso premium (paywall). Layout de alta conversão:
 * X sempre visível, título contextual, 3 benefícios, bloco de preço
 * "SEM MENSALIDADE" com pagamento único de 90 dias, CTA "Liberar Acesso
 * Completo" e rodapé com restauração + microcopy de compra segura.
 * Alto contraste e botões grandes, em pt-BR. O produto é pagamento único
 * (não é mensalidade/renovação), então a CTA fala em liberar acesso.
 */
export function PaywallModal({
  visivel,
  contexto,
  aoFechar,
  comprarPasse90dias,
  restaurar,
}: PaywallModalProps) {
  const [processando, setProcessando] = useState(false);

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
          className="gap-5 rounded-t-3xl bg-surface px-5 pb-8 pt-5"
        >
          {/* (1) X sempre visível no topo direito. */}
          <View className="flex-row items-start justify-between">
            <Text className="flex-1 pr-3 text-2xl font-bold leading-7 text-ink">
              {TITULOS[contexto]}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={aoFechar}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted active:opacity-70"
            >
              <Ionicons name="close" color="#0F172A" size={24} />
            </Pressable>
          </View>

          {/* (2) Subtítulo. */}
          <Text className="-mt-2 text-base text-ink-muted">
            Estude no celular, 100% offline e sem anúncios atrapalhando.
          </Text>

          {/* (3) Exatamente 3 benefícios. */}
          <View className="gap-3">
            {BENEFICIOS.map((beneficio) => (
              <View
                key={beneficio.texto}
                className="flex-row items-center gap-3"
              >
                <Ionicons name={beneficio.icone} color="#16A34A" size={24} />
                <Text className="flex-1 text-base font-bold text-ink">
                  {beneficio.texto}
                </Text>
              </View>
            ))}
          </View>

          {/* (4) Bloco de preço: SEM MENSALIDADE + R$ 29,90 + pagamento único. */}
          <View className="items-center gap-1 rounded-2xl bg-surface-muted p-5">
            <View className="rounded-full bg-success px-3 py-1">
              <Text className="text-xs font-bold text-white">
                {PRODUTO_SELO}
              </Text>
            </View>
            <Text className="text-4xl font-bold text-brand">
              {PRODUTO_PRECO}
            </Text>
            <Text className="text-center text-sm font-semibold text-ink">
              {PRODUTO_DESCRICAO}
            </Text>
            <Text className="mt-1 text-center text-sm text-ink-muted">
              Menos que um lanche na estrada para não pagar taxa de reprovação.
            </Text>
          </View>

          {/* (5) CTA primário. */}
          <PrimaryButton
            rotulo={processando ? 'Processando...' : 'Liberar Acesso Completo'}
            onPress={() => {
              void liberarAcesso();
            }}
            desabilitado={processando}
          />

          {/* (6) Rodapé: Restaurar compra + microcopy de compra segura. */}
          <View className="items-center gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Restaurar compra"
              onPress={() => {
                void restaurarCompra();
              }}
              disabled={processando}
              className="min-h-[44px] items-center justify-center px-4 py-2 active:opacity-60"
            >
              <Text className="text-base font-bold text-brand">
                Restaurar compra
              </Text>
            </Pressable>
            <Text className="text-center text-xs text-ink-muted">
              Compra segura processada pela loja do seu aparelho.
            </Text>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
