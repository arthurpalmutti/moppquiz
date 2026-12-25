import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function QuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="text-2xl font-bold text-ink">Simulado em andamento</Text>
      <Text className="mt-3 text-center text-lg text-ink-muted">
        Modo selecionado: {id ?? 'desconhecido'}
      </Text>
    </View>
  );
}
