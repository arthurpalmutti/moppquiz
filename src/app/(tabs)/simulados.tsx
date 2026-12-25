import { Text, View } from 'react-native';

export default function SimuladosScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="text-2xl font-bold text-ink">Simulados</Text>
      <Text className="mt-3 text-center text-lg text-ink-muted">
        Escolha um modo de simulado para começar.
      </Text>
    </View>
  );
}
