import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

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
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: COR_ATIVA,
        tabBarInactiveTintColor: COR_INATIVA,
        tabBarLabelStyle: { fontSize: 14, fontWeight: '600' },
        tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6 },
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
