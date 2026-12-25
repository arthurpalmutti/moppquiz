import { Text, View } from 'react-native';

export default function InicioScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="text-3xl font-bold text-ink">Simulado MOPP</Text>
      <Text className="mt-3 text-center text-lg text-ink-muted">
        Estude para a prova do MOPP de forma rápida e offline.
      </Text>
    </View>
  );
}
