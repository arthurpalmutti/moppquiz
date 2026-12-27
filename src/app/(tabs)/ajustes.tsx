import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePaywall } from '@/components/PaywallProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { limparHistorico, resetFullExamsUsed } from '@/lib/storage';
import { useTheme } from '@/lib/theme';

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
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 px-5 py-4 active:opacity-90"
      style={{ backgroundColor: colors.surface, borderColor: colors.border }}
    >
      <Ionicons
        name={icone}
        color={perigo ? colors.danger : colors.accent}
        size={24}
      />
      <View className="flex-1 gap-0.5">
        <Text
          className="text-base font-bold"
          style={{ color: perigo ? colors.danger : colors.text }}
        >
          {titulo}
        </Text>
        <Text className="text-sm" style={{ color: colors.textSecondary }}>
          {descricao}
        </Text>
      </View>
      <Ionicons
        name="chevron-forward"
        color={colors.textSecondary}
        size={22}
      />
    </Pressable>
  );
}

export default function AjustesScreen() {
  const { abrirPaywall, isPro: ehPro, restaurar, definirProDev } = usePaywall();
  const { colors, isDark, toggleTheme } = useTheme();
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
    <SafeAreaView
      edges={['top']}
      className="flex-1"
      style={{ backgroundColor: colors.bg }}
    >
      <ScrollView
        className="flex-1"
        style={{ backgroundColor: colors.bg }}
        contentContainerClassName="gap-6 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold" style={{ color: colors.text }}>
            Ajustes
          </Text>
          <Text className="text-base" style={{ color: colors.textSecondary }}>
            Gerencie seu acesso e preferências.
          </Text>
        </View>

        {/* Status da conta. */}
        <View
          className="gap-4 rounded-2xl p-5"
          style={{
            backgroundColor: ehPro ? colors.success : colors.surface,
          }}
        >
          <View className="flex-row items-center gap-4">
            <Ionicons
              name={ehPro ? 'checkmark-circle' : 'star-outline'}
              color={ehPro ? '#FFFFFF' : colors.accent}
              size={28}
            />
            <View className="flex-1 gap-0.5">
              <Text
                className="text-lg font-bold"
                style={{ color: ehPro ? '#FFFFFF' : colors.text }}
              >
                {ehPro ? 'Acesso Completo Ativo ✓' : 'Plano Gratuito'}
              </Text>
              <Text
                className="text-sm"
                style={{ color: ehPro ? '#FFFFFF' : colors.textSecondary }}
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

        {/* Preferências. */}
        <View className="gap-3">
          <View
            className="min-h-[56px] flex-row items-center gap-4 rounded-2xl border-2 px-5 py-4"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <Ionicons
              name={isDark ? 'moon' : 'moon-outline'}
              color={colors.accent}
              size={24}
            />
            <View className="flex-1 gap-0.5">
              <Text
                className="text-base font-bold"
                style={{ color: colors.text }}
              >
                Modo Noite (Cabine)
              </Text>
              <Text className="text-sm" style={{ color: colors.textSecondary }}>
                Tema escuro para estudar com pouca luz, dentro da cabine.
              </Text>
            </View>
            <Switch
              accessibilityRole="switch"
              accessibilityLabel="Modo Noite (Cabine)"
              value={isDark}
              onValueChange={() => toggleTheme()}
              thumbColor="#FFFFFF"
              trackColor={{ false: '#CBD5E1', true: '#EA580C' }}
              style={{ minWidth: 44, minHeight: 44 }}
            />
          </View>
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
          <View
            className="gap-3 rounded-2xl border-2 border-dashed p-4"
            style={{ borderColor: colors.border }}
          >
            <Text
              className="text-sm font-bold"
              style={{ color: colors.textSecondary }}
            >
              Controles de Teste (DEV)
            </Text>
            <LinhaAjuste
              icone="swap-horizontal"
              titulo="Alternar para Acesso Completo"
              descricao={`Status atual: ${
                ehPro ? 'Acesso Completo' : 'Gratuito'
              }. Toque para alternar.`}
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

        {/* Rodapé: identidade do app + aviso de independência (Google Play). */}
        <View className="items-center gap-3 pt-4">
          <View className="items-center">
            <Text className="text-sm" style={{ color: colors.textSecondary }}>
              Simulado MOPP
            </Text>
            <Text className="text-sm" style={{ color: colors.textSecondary }}>
              Versão {versao}
            </Text>
          </View>
          <Text
            className="text-center text-xs leading-5"
            style={{ color: colors.textSecondary }}
          >
            Aplicativo independente de estudos para o curso MOPP. Não possui
            vínculo com DETRAN, SENATRAN, CONTRAN ou órgãos governamentais.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
