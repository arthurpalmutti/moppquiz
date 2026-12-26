import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { PRODUTO_NOME, PRODUTO_PRECO } from '@/lib/purchases';

type PaywallModalProps = {
  /** Controla a visibilidade do modal. */
  visivel: boolean;
  /** Fecha o modal. */
  aoFechar: () => void;
  /** Inicia a compra do "Passe 90 dias". */
  comprarPasse90dias: () => Promise<void>;
  /** Restaura compras anteriores. Retorna true se liberou o Pro. */
  restaurar: () => Promise<boolean>;
};

const BENEFICIOS = [
  'Sem anúncios',
  'Acesso completo a todos os simulados',
  'Todas as matérias e placas de perigo',
];

/**
 * Modal de assinatura (paywall). Apresenta o "Passe 90 dias" por R$ 29,90,
 * um botão de compra em destaque, restauração de compra e os benefícios.
 * Alto contraste e botões grandes, em pt-BR.
 */
export function PaywallModal({
  visivel,
  aoFechar,
  comprarPasse90dias,
  restaurar,
}: PaywallModalProps) {
  const [processando, setProcessando] = useState(false);

  const assinar = async () => {
    if (processando) {
      return;
    }
    setProcessando(true);
    try {
      await comprarPasse90dias();
      Alert.alert('Tudo certo!', 'Sua assinatura Pro foi ativada.');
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
        Alert.alert('Compra restaurada', 'Seu acesso Pro foi recuperado.');
        aoFechar();
      } else {
        Alert.alert(
          'Nenhuma compra encontrada',
          'Não encontramos uma assinatura para restaurar.',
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
          <View className="flex-row items-center justify-between">
            <Text className="text-2xl font-bold text-ink">Assine o Pro</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar"
              onPress={aoFechar}
              className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted active:opacity-70"
            >
              <Ionicons name="close" color="#0F172A" size={24} />
            </Pressable>
          </View>

          <View className="gap-1 rounded-2xl bg-surface-muted p-5">
            <Text className="text-lg font-bold text-ink">{PRODUTO_NOME}</Text>
            <Text className="text-3xl font-bold text-brand">{PRODUTO_PRECO}</Text>
            <Text className="text-sm text-ink-muted">
              Acesso completo por 90 dias.
            </Text>
          </View>

          <View className="gap-3">
            {BENEFICIOS.map((beneficio) => (
              <View key={beneficio} className="flex-row items-center gap-3">
                <Ionicons name="checkmark-circle" color="#16A34A" size={24} />
                <Text className="flex-1 text-base text-ink">{beneficio}</Text>
              </View>
            ))}
          </View>

          <View className="gap-3">
            <PrimaryButton
              rotulo={processando ? 'Processando...' : 'Assinar'}
              onPress={assinar}
              desabilitado={processando}
            />
            <PrimaryButton
              rotulo="Restaurar compra"
              variante="secundario"
              onPress={restaurarCompra}
              desabilitado={processando}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
