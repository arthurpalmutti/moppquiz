import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { limparHistorico } from '@/lib/storage';

function LinhaAjuste({
  icone,
  titulo,
  descricao,
  onPress,
  perigo = false,
}: {
  icone: React.ComponentProps<typeof Ionicons>['name'];
  titulo: string;
  descricao: string;
  onPress: () => void;
  perigo?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 border-surface-border bg-surface px-5 py-4 active:bg-surface-muted"
    >
      <Ionicons name={icone} color={perigo ? '#DC2626' : '#1D4ED8'} size={24} />
      <View className="flex-1 gap-0.5">
        <Text
          className={`text-base font-bold ${perigo ? 'text-danger' : 'text-ink'}`}
        >
          {titulo}
        </Text>
        <Text className="text-sm text-ink-muted">{descricao}</Text>
      </View>
      <Ionicons name="chevron-forward" color="#475569" size={22} />
    </Pressable>
  );
}

export default function AjustesScreen() {
  const { abrirPaywall, isPro: ehPro, restaurar } = usePaywall();
  const [restaurando, setRestaurando] = useState(false);

  const confirmarLimpeza = useCallback(() => {
    Alert.alert(
      'Limpar histórico',
      'Tem certeza que deseja apagar todo o histórico de simulados e os erros a revisar? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: () => {
            void limparHistorico();
          },
        },
      ],
    );
  }, []);

  // Restauração real: tenta recuperar a assinatura. Se não houver compra,
  // oferece o paywall para assinar.
  const restaurarCompra = useCallback(async () => {
    if (restaurando) {
      return;
    }
    setRestaurando(true);
    try {
      const ok = await restaurar();
      if (ok) {
        Alert.alert('Compra restaurada', 'Seu acesso Pro foi recuperado.');
      } else {
        Alert.alert(
          'Nenhuma compra encontrada',
          'Não encontramos uma assinatura para restaurar.',
          [
            { text: 'Fechar', style: 'cancel' },
            { text: 'Assinar', onPress: abrirPaywall },
          ],
        );
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível restaurar a compra.');
    } finally {
      setRestaurando(false);
    }
  }, [restaurando, restaurar, abrirPaywall]);

  const versao = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-6 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink">Ajustes</Text>
          <Text className="text-base text-ink-muted">
            Gerencie sua assinatura e preferências.
          </Text>
        </View>

        <View
          className={`flex-row items-center gap-4 rounded-2xl p-5 ${
            ehPro ? 'bg-success' : 'bg-surface-muted'
          }`}
        >
          <Ionicons
            name={ehPro ? 'star' : 'star-outline'}
            color={ehPro ? '#FFFFFF' : '#1D4ED8'}
            size={28}
          />
          <View className="flex-1 gap-0.5">
            <Text
              className={`text-lg font-bold ${ehPro ? 'text-white' : 'text-ink'}`}
            >
              {ehPro ? 'Versão Pro ativa' : 'Versão gratuita'}
            </Text>
            <Text
              className={`text-sm ${ehPro ? 'text-white' : 'text-ink-muted'}`}
            >
              {ehPro
                ? 'Você tem acesso a todos os simulados e matérias.'
                : 'Assine o Pro para liberar todos os simulados.'}
            </Text>
          </View>
        </View>

        <View className="gap-3">
          <LinhaAjuste
            icone="refresh"
            titulo="Restaurar compra"
            descricao={
              restaurando
                ? 'Restaurando...'
                : 'Recupere uma assinatura já adquirida.'
            }
            onPress={() => {
              void restaurarCompra();
            }}
          />
          <LinhaAjuste
            icone="trash"
            titulo="Limpar histórico"
            descricao="Apaga os simulados realizados e os erros a revisar."
            onPress={confirmarLimpeza}
            perigo
          />
        </View>

        <View className="items-center pt-4">
          <Text className="text-sm text-ink-muted">Simulado MOPP</Text>
          <Text className="text-sm text-ink-muted">Versão {versao}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
