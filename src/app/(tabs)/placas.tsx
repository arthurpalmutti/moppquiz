import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Flashcard } from '@/components/Flashcard';
import { usePaywall } from '@/components/PaywallProvider';
import { loadPlacas } from '@/lib/quiz';

export default function PlacasScreen() {
  const { isPro, abrirPaywall } = usePaywall();
  const placas = loadPlacas();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView
        className="flex-1 bg-surface"
        contentContainerClassName="gap-5 px-5 py-6"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className="gap-1">
          <Text className="text-2xl font-bold text-ink">Placas de Perigo</Text>
          <Text className="text-base text-ink-muted">
            Toque num cartão para virar e revisar a placa.
          </Text>
        </View>

        <View className="gap-4">
          {placas.map((placa) => (
            <Flashcard
              key={placa.id}
              placa={placa}
              // Gating: placas isFree:false ficam bloqueadas quando não é Pro.
              bloqueada={!placa.isFree && !isPro}
              onBloqueada={abrirPaywall}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
