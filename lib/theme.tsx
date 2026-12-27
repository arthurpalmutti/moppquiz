// Modo Noite (Modo Cabine): provedor de tema persistido do app.
//
// Mantém um único estado 'light' | 'dark' (padrão 'light'), persistido em
// AsyncStorage na chave '@mopp/theme'.
//
// Esta é a fonte única de verdade de cor do app. `useTheme()` expõe um objeto
// `colors: Colors` tipado (um token ausente é erro de compilação) além dos
// campos legados `tema`/`alternar`/`definir`, mantidos por compatibilidade.
//
// A UI do app NÃO depende mais do colorScheme do nativewind: após o FEAT-002
// não há mais classes `dark:` nas telas/componentes; todas as cores que mudam
// com o tema vêm de `colors`/`isDark` deste contexto, de modo que alternar o
// tema é uma re-renderização de contexto do React que atinge instantaneamente
// a tela atual, a tabBar e as abas-irmãs já montadas. Ainda chamamos
// `colorScheme.set(...)` em um guard try/catch porque é inofensivo e mantém o
// hook `useColorScheme()` do nativewind coerente caso algum módulo de terceiros
// o leia; nenhuma cor da UI própria depende disso.
//
// O chrome nativo (header do Stack, tabBar das Tabs, StatusBar) não usa
// className — usa objetos de estilo em JS. Para isso, `coresTema(tema)`
// devolve as cores por tema que esses componentes consomem; ela é derivada de
// `colorsDe(tema)` para não duplicar valores hex.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { colorScheme } from 'nativewind';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Appearance } from 'react-native';

export type Tema = 'light' | 'dark';

// Chave namespaced, coerente com lib/storage.ts.
const CHAVE_TEMA = '@mopp/theme';

// ---------------------------------------------------------------------------
// Paleta tipada (fonte única de verdade de cor do app).
//
// `ColorToken` é a união de todos os tokens semânticos de cor. `Colors` é um
// Record sobre essa união, de modo que referenciar um token inexistente — ou
// esquecer de definir um — é erro de compilação (tsc). `statusBar` fica fora do
// Record por ter um tipo próprio ('light' | 'dark').
// ---------------------------------------------------------------------------
export type ColorToken =
  | 'bg'
  | 'surface'
  | 'surfaceMuted'
  | 'border'
  | 'text'
  | 'textSecondary'
  | 'textMuted'
  | 'accent'
  | 'accentOnDark'
  | 'heroBg'
  | 'tabBg'
  | 'tabBorder'
  | 'headerBg'
  | 'headerText'
  | 'headerTint'
  | 'tabInactive'
  | 'tabActive'
  | 'badgeBg'
  | 'success'
  | 'successBg'
  | 'warn'
  | 'warnBg'
  | 'danger'
  | 'dangerBg'
  | 'dangerBorder';

export type Colors = Record<ColorToken, string> & {
  // Estilo da StatusBar ('light' em fundo escuro, 'dark' em fundo claro).
  statusBar: 'light' | 'dark';
};

// Tema claro. Valores conforme a paleta v5 (seção 2.2) e o uso real das telas.
const CORES_LIGHT: Colors = Object.freeze({
  bg: '#F1F5F9',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#475569',
  accent: '#EA580C',
  accentOnDark: '#F97316',
  heroBg: '#0F172A', // grafite do hero, sempre escuro
  // Chrome nativo e derivados.
  tabBg: '#FFFFFF', // = surface
  tabBorder: '#E2E8F0', // = border
  headerBg: '#FFFFFF', // = surface
  headerText: '#0F172A', // = text
  headerTint: '#475569', // = textSecondary
  tabInactive: '#475569', // = textSecondary
  tabActive: '#EA580C', // = accent
  badgeBg: '#F1F5F9', // = surfaceMuted
  // Semânticos + seus fundos suaves.
  success: '#16A34A',
  successBg: '#DCFCE7',
  warn: '#D97706',
  warnBg: '#FEF3C7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  dangerBorder: '#FECACA',
  statusBar: 'dark',
});

// Tema escuro.
const CORES_DARK: Colors = Object.freeze({
  bg: '#0B1120',
  surface: '#1E293B',
  surfaceMuted: '#0B1120',
  border: '#334155',
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#94A3B8',
  accent: '#F97316',
  accentOnDark: '#F97316',
  heroBg: '#0F172A', // grafite do hero, sempre escuro (igual ao claro)
  // Chrome nativo e derivados.
  tabBg: '#1E293B', // = surface
  tabBorder: '#334155', // = border
  headerBg: '#1E293B', // = surface
  headerText: '#F8FAFC', // = text
  headerTint: '#94A3B8', // = textSecondary
  tabInactive: '#94A3B8', // = textSecondary
  tabActive: '#F97316', // = accent
  badgeBg: '#0B1120', // = surfaceMuted
  // Semânticos + seus fundos suaves.
  success: '#22C55E',
  successBg: '#064E3B',
  warn: '#F59E0B',
  warnBg: '#451A03',
  danger: '#EF4444',
  dangerBg: '#450A0A',
  dangerBorder: '#7F1D1D',
  statusBar: 'light',
});

// Devolve a paleta tipada do tema informado.
export function colorsDe(tema: Tema): Colors {
  return tema === 'dark' ? CORES_DARK : CORES_LIGHT;
}

// Cores do chrome nativo por tema. Derivadas de `colorsDe(tema)` para não
// duplicar valores hex; o header/tabBar/statusbar consomem esse formato.
export type CoresTema = {
  // Fundo do header do Stack e da tabBar.
  headerBackground: string;
  tabBarBackground: string;
  // Borda superior da tabBar / sombra do header.
  border: string;
  // Tinta de texto/ícone do header e rótulo inativo da tabBar.
  headerTint: string;
  tabInactive: string;
  // Tinta ativa da tabBar: laranja MOPP (alta ênfase no escuro).
  tabActive: string;
  // Estilo da StatusBar ('light' em fundo escuro, 'dark' em fundo claro).
  statusBar: 'light' | 'dark';
};

export function coresTema(tema: Tema): CoresTema {
  const c = colorsDe(tema);
  return {
    headerBackground: c.headerBg,
    tabBarBackground: c.tabBg,
    border: c.tabBorder,
    headerTint: c.headerText,
    tabInactive: c.tabInactive,
    tabActive: c.tabActive,
    statusBar: c.statusBar,
  };
}

type ContextoTema = {
  tema: Tema;
  // Alterna entre claro e escuro, persiste e aplica no nativewind.
  alternar: () => void;
  // Define explicitamente um tema, persiste e aplica no nativewind.
  definir: (v: Tema) => void;
  // --- API nova (fonte única de verdade para o dark: sweep do FEAT-002) ---
  // Nome em inglês equivalente a `tema`.
  theme: Tema;
  // Conveniência: tema === 'dark'.
  isDark: boolean;
  // Alias de `alternar`.
  toggleTheme: () => void;
  // Paleta tipada do tema atual (recalculada ao alternar).
  colors: Colors;
};

const TemaContext = createContext<ContextoTema | null>(null);

// Aplica o tema no nativewind (classes `dark:` e useColorScheme()).
function aplicarColorScheme(tema: Tema): void {
  try {
    colorScheme.set(tema);
  } catch {
    // Em ambientes sem o runtime do nativewind (ex.: alguns testes), ignora.
  }
}

// Força o esquema de cor nativo (diálogos/alertas do SO acompanham o tema).
// Verificado em RN 0.88 (Expo SDK 58): Appearance.setColorScheme aceita
// 'light' | 'dark'. Guardado em try/catch + typeof para plataformas onde o
// módulo nativo não existe (não deve lançar nunca).
function aplicarAppearance(tema: Tema): void {
  try {
    if (typeof Appearance?.setColorScheme === 'function') {
      Appearance.setColorScheme(tema);
    }
  } catch {
    // Silencioso de propósito: é apenas para o chrome de diálogos nativos.
  }
}

// Persiste o tema; falha de escrita é silenciosa (app segue funcionando).
async function persistir(tema: Tema): Promise<void> {
  try {
    await AsyncStorage.setItem(CHAVE_TEMA, tema);
  } catch {
    // Silencioso de propósito.
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Começa em 'light' (default) e aplica imediatamente, para não haver flash
  // antes da leitura assíncrona do armazenamento.
  const [tema, setTema] = useState<Tema>('light');

  useEffect(() => {
    aplicarColorScheme('light');
    aplicarAppearance('light');
    let ativo = true;
    (async () => {
      try {
        const salvo = await AsyncStorage.getItem(CHAVE_TEMA);
        const proximo: Tema = salvo === 'dark' ? 'dark' : 'light';
        if (!ativo) {
          return;
        }
        setTema(proximo);
        aplicarColorScheme(proximo);
        aplicarAppearance(proximo);
      } catch {
        // Leitura tolerante: mantém o padrão 'light'.
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const valor = useMemo<ContextoTema>(() => {
    const definir = (v: Tema) => {
      setTema(v);
      aplicarColorScheme(v);
      aplicarAppearance(v);
      void persistir(v);
    };
    const alternar = () => definir(tema === 'dark' ? 'light' : 'dark');
    return {
      tema,
      definir,
      alternar,
      // API nova, derivada do mesmo estado.
      theme: tema,
      isDark: tema === 'dark',
      toggleTheme: alternar,
      colors: colorsDe(tema),
    };
  }, [tema]);

  return <TemaContext.Provider value={valor}>{children}</TemaContext.Provider>;
}

export function useTheme(): ContextoTema {
  const ctx = useContext(TemaContext);
  if (!ctx) {
    throw new Error('useTheme deve ser usado dentro de <ThemeProvider>.');
  }
  return ctx;
}
