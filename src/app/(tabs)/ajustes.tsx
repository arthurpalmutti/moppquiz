import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { limparHistorico, resetFullExamsUsed } from '@/lib/storage';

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
  const { abrirPaywall, isPro: ehPro, restaurar, definirProDev } = usePaywall();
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

  // Restauração real: tenta recuperar a compra. Se não houver, oferece o paywall.
  const restaurarCompra = useCallback(async () => {
    if (restaurando) {
      return;
    }
    setRestaurando(true);
    try {
      const ok = await restaurar();
      if (ok) {
        Alert.alert('Compra restaurada', 'Seu acesso completo foi recuperado.');
      } else {
        Alert.alert(
          'Nenhuma compra encontrada',
          'Não encontramos uma compra para restaurar.',
          [
            { text: 'Fechar', style: 'cancel' },
            {
              text: 'Liberar acesso',
              onPress: () => abrirPaywall('default'),
            },
          ],
        );
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível restaurar a compra.');
    } finally {
      setRestaurando(false);
    }
  }, [restaurando, restaurar, abrirPaywall]);

  // --- Controles de teste (DEV) --------------------------------------------
  const alternarProDev = useCallback(async () => {
    await definirProDev(!ehPro);
  }, [definirProDev, ehPro]);

  const resetarProvaGratis = useCallback(async () => {
    await resetFullExamsUsed();
    Alert.alert(
      'Pronto',
      'A prova completa gratuita foi liberada novamente para teste.',
    );
  }, []);

  const versao = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-6 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink">Ajustes</Text>
          <Text className="text-base text-ink-muted">
            Gerencie seu acesso e preferências.
          </Text>
        </View>

        {/* Status da conta. */}
        <View
          className={`gap-4 rounded-2xl p-5 ${
            ehPro ? 'bg-success' : 'bg-surface-muted'
          }`}
        >
          <View className="flex-row items-center gap-4">
            <Ionicons
              name={ehPro ? 'checkmark-circle' : 'star-outline'}
              color={ehPro ? '#FFFFFF' : '#1D4ED8'}
              size={28}
            />
            <View className="flex-1 gap-0.5">
              <Text
                className={`text-lg font-bold ${ehPro ? 'text-white' : 'text-ink'}`}
              >
                {ehPro ? 'Acesso Completo Ativo ✓' : 'Plano Gratuito'}
              </Text>
              <Text
                className={`text-sm ${ehPro ? 'text-white' : 'text-ink-muted'}`}
              >
                {ehPro
                  ? 'Você tem acesso a todas as matérias, placas e modos.'
                  : 'Libere todas as matérias, placas e o modo Revisar Erros.'}
              </Text>
            </View>
          </View>
          {!ehPro ? (
            <PrimaryButton
              rotulo="Liberar Acesso Completo"
              onPress={() => abrirPaywall('default')}
            />
          ) : null}
        </View>

        <View className="gap-3">
          <LinhaAjuste
            icone="refresh"
            titulo="Restaurar compra"
            descricao={
              restaurando
                ? 'Restaurando...'
                : 'Recupere uma compra já realizada.'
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

        {/* Controles de teste, apenas em desenvolvimento. */}
        {__DEV__ ? (
          <View className="gap-3 rounded-2xl border-2 border-dashed border-surface-border p-4">
            <Text className="text-sm font-bold text-ink-muted">
              Controles de Teste (DEV)
            </Text>
            <LinhaAjuste
              icone="swap-horizontal"
              titulo={ehPro ? 'Voltar para Gratuito' : 'Ativar acesso PRO'}
              descricao={`Status atual: ${ehPro ? 'PRO' : 'Gratuito'}. Toque para alternar.`}
              onPress={() => {
                void alternarProDev();
              }}
            />
            <LinhaAjuste
              icone="reload"
              titulo="Resetar prova completa grátis"
              descricao="Libera de novo a primeira prova completa gratuita."
              onPress={() => {
                void resetarProvaGratis();
              }}
            />
          </View>
        ) : null}

        <View className="items-center pt-4">
          <Text className="text-sm text-ink-muted">Simulado MOPP</Text>
          <Text className="text-sm text-ink-muted">Versão {versao}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
