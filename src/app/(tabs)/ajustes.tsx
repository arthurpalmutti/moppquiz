import { Text, View } from 'react-native';

export default function AjustesScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="text-2xl font-bold text-ink">Ajustes</Text>
      <Text className="mt-3 text-center text-lg text-ink-muted">
        Gerencie sua assinatura e preferências do aplicativo.
      </Text>
    </View>
  );
}
