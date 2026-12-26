import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const COR_ATIVA = '#1D4ED8'; // brand
const COR_INATIVA = '#475569'; // ink.muted

type IconeAba = {
  nome: ComponentProps<typeof Ionicons>['name'];
  cor: string;
  tamanho: number;
};

function IconeTab({ nome, cor, tamanho }: IconeAba) {
  return <Ionicons name={nome} color={cor} size={tamanho} />;
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  // Respeita a área segura inferior (barra de gestos no iOS, barra de navegação
  // no Android) para que ícones e textos das abas não fiquem cortados.
  const paddingBottom = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COR_ATIVA,
        tabBarInactiveTintColor: COR_INATIVA,
        // fontSize 11 mantém os rótulos de 1 palavra em uma única linha mesmo
        // com 5 abas em telas estreitas (labels não quebram).
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          height: 64 + paddingBottom,
          paddingBottom,
          paddingTop: 6,
        },
        tabBarIconStyle: { marginTop: 2 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => (
            <IconeTab nome="home" cor={String(color)} tamanho={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="simulados"
        options={{
          title: 'Simulados',
          tabBarIcon: ({ color, size }) => (
            <IconeTab nome="document-text" cor={String(color)} tamanho={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="placas"
        options={{
          title: 'Placas',
          tabBarIcon: ({ color, size }) => (
            <IconeTab nome="warning" cor={String(color)} tamanho={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="guia"
        options={{
          title: 'Guia',
          tabBarIcon: ({ color, size }) => (
            <IconeTab nome="book" cor={String(color)} tamanho={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="ajustes"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color, size }) => (
            <IconeTab nome="settings" cor={String(color)} tamanho={size} />
          ),
        }}
      />
    </Tabs>
  );
}
