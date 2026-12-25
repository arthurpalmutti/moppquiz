import { Text, View } from 'react-native';

export default function PlacasScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="text-2xl font-bold text-ink">Placas de Perigo</Text>
      <Text className="mt-3 text-center text-lg text-ink-muted">
        Revise as placas de identificação de risco com flashcards.
      </Text>
    </View>
  );
}
