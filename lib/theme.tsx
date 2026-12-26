// Modo Noite (Modo Cabine): provedor de tema persistido do app.
//
// Mantém um único estado 'light' | 'dark' (padrão 'light'), persistido em
// AsyncStorage na chave '@mopp/theme'. Ao montar, lê o valor salvo e aplica em
// nativewind via `colorScheme.set(...)`, de modo que as classes `dark:` e o
// hook `useColorScheme()` do nativewind concordem com o estado daqui.
//
// O chrome nativo (header do Stack, tabBar das Tabs, StatusBar) não usa
// className — usa objetos de estilo em JS. Para isso, `coresTema(tema)`
// devolve as cores por tema que esses componentes consomem.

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

export type Tema = 'light' | 'dark';

// Chave namespaced, coerente com lib/storage.ts.
const CHAVE_TEMA = '@mopp/theme';

// Cores do chrome nativo por tema. Espelham os tokens da paleta v5 (seção 2.2)
// definidos em tailwind.config.js, para que o header/tabBar/statusbar fiquem
// visualmente alinhados com as telas estilizadas por className.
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
  if (tema === 'dark') {
    return {
      headerBackground: '#1E293B', // card-dark
      tabBarBackground: '#1E293B', // card-dark
      border: '#334155', // cardBorder-dark
      headerTint: '#F8FAFC', // ink-darkmode
      tabInactive: '#94A3B8', // inkMuted-dark
      tabActive: '#F97316', // mopp-hi (laranja alta ênfase)
      statusBar: 'light',
    };
  }
  return {
    headerBackground: '#FFFFFF', // card
    tabBarBackground: '#FFFFFF', // card
    border: '#E2E8F0', // cardBorder
    headerTint: '#0F172A', // ink
    tabInactive: '#475569', // inkMuted
    tabActive: '#EA580C', // mopp (laranja MOPP)
    statusBar: 'dark',
  };
}

type ContextoTema = {
  tema: Tema;
  // Alterna entre claro e escuro, persiste e aplica no nativewind.
  alternar: () => void;
  // Define explicitamente um tema, persiste e aplica no nativewind.
  definir: (v: Tema) => void;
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
      void persistir(v);
    };
    return {
      tema,
      definir,
      alternar: () => definir(tema === 'dark' ? 'light' : 'dark'),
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
