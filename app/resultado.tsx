import { Text, View } from 'react-native';

export default function ResultadoScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="text-2xl font-bold text-ink">Resultado</Text>
      <Text className="mt-3 text-center text-lg text-ink-muted">
        Aqui aparecerá o seu desempenho no simulado.
      </Text>
    </View>
  );
}
