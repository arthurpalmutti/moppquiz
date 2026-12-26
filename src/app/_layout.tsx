import '../../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PaywallProvider } from '@/components/PaywallProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PaywallProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="quiz/[id]"
            options={{
              headerShown: true,
              title: 'Simulado',
              headerBackTitle: 'Voltar',
              headerBackButtonDisplayMode: 'minimal',
              headerTransparent: false,
              headerStyle: { backgroundColor: '#ffffff' },
              headerShadowVisible: true,
              headerLargeTitle: false,
            }}
          />
          <Stack.Screen
            name="resultado"
            options={{
              headerShown: true,
              title: 'Resultado',
              headerBackTitle: 'Voltar',
              headerBackButtonDisplayMode: 'minimal',
              headerTransparent: false,
              headerStyle: { backgroundColor: '#ffffff' },
              headerShadowVisible: true,
              headerLargeTitle: false,
            }}
          />
          <Stack.Screen
            name="guia/[slug]"
            options={{
              headerShown: true,
              // O título é definido dinamicamente pela própria tela (titulo do
              // módulo) via Stack.Screen options lá dentro.
              title: 'Guia',
              headerBackTitle: 'Voltar',
              headerBackButtonDisplayMode: 'minimal',
              headerTransparent: false,
              headerStyle: { backgroundColor: '#ffffff' },
              headerShadowVisible: true,
              headerLargeTitle: false,
            }}
          />
        </Stack>
      </PaywallProvider>
    </SafeAreaProvider>
  );
}
