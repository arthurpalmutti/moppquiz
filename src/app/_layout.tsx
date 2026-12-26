import '../../global.css';

import {
  Oswald_600SemiBold,
  Oswald_700Bold,
  useFonts,
} from '@expo-google-fonts/oswald';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PaywallProvider } from '@/components/PaywallProvider';
import { coresTema, ThemeProvider, useTheme } from '@/lib/theme';

// Nomes de família expostos para headers/marca/números grandes aplicarem via
// style={{ fontFamily: FONTE_TITULO }}. O corpo de texto continua na fonte do
// sistema. (As chaves do mapa do useFonts viram os nomes de fontFamily.)
export const FONTE_TITULO = 'Oswald_700Bold';
export const FONTE_SUBTITULO = 'Oswald_600SemiBold';

// Chrome nativo (Stack headers + StatusBar) temático. Vive dentro do
// ThemeProvider para ler o tema atual; o chrome usa objetos de estilo JS, não
// className.
function ChromeNavegacao() {
  const { tema } = useTheme();
  const cores = coresTema(tema);

  const opcoesHeader = {
    headerShown: true as const,
    headerBackTitle: 'Voltar',
    headerBackButtonDisplayMode: 'minimal' as const,
    headerTransparent: false,
    headerStyle: { backgroundColor: cores.headerBackground },
    headerTintColor: cores.headerTint,
    headerShadowVisible: true,
    headerLargeTitle: false,
  };

  return (
    <>
      <StatusBar style={cores.statusBar} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="quiz/[id]"
          options={{ ...opcoesHeader, title: 'Simulado' }}
        />
        <Stack.Screen
          name="resultado"
          options={{ ...opcoesHeader, title: 'Resultado' }}
        />
        <Stack.Screen
          name="guia/[slug]"
          // O título é definido dinamicamente pela própria tela (título do
          // módulo) via Stack.Screen options lá dentro.
          options={{ ...opcoesHeader, title: 'Guia' }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  // Carrega a família Oswald para títulos/marca. Não bloqueia indefinidamente:
  // se a fonte não carregar (ou falhar), o app renderiza com a fonte do
  // sistema; os estilos que pedem 'Oswald_*' simplesmente caem no fallback.
  const [fontesCarregadas, erroFontes] = useFonts({
    Oswald_600SemiBold,
    Oswald_700Bold,
  });

  useEffect(() => {
    if (erroFontes) {
      // Falha de fonte não deve derrubar o app; registra para diagnóstico.
      console.warn('Falha ao carregar as fontes Oswald:', erroFontes);
    }
  }, [erroFontes]);

  // Enquanto as fontes não resolvem (e não houve erro), renderiza nada por um
  // breve instante. Como useFonts resolve rápido com fontes empacotadas, isso
  // nunca é uma espera indefinida; qualquer erro libera a renderização.
  if (!fontesCarregadas && !erroFontes) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <PaywallProvider>
          <ChromeNavegacao />
        </PaywallProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
