/** @type {import('tailwindcss').Config} */
module.exports = {
  // Modo Noite (Modo Cabine): a classe `dark` é aplicada programaticamente pelo
  // ThemeProvider (lib/theme.tsx) via nativewind `colorScheme.set(...)`. As
  // telas escrevem pares de classe do tipo `bg-canvas dark:bg-canvas-dark`.
  darkMode: 'class',
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './hooks/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // ---------------------------------------------------------------
        // Paleta oficial MOPP v5 (grafite + laranja), seção 2.2 do spec.
        // Cada token semântico tem um valor base (claro) e um par `-dark`
        // usado via `dark:` no className. Chrome nativo (header/tabbar/
        // statusbar) lê as mesmas cores em JS por lib/theme.tsx:coresTema().
        // ---------------------------------------------------------------
        // Fundo de tela.
        canvas: '#F1F5F9',
        'canvas-dark': '#0B1120',
        // Cartões/superfícies elevadas.
        card: '#FFFFFF',
        'card-dark': '#1E293B',
        // Borda de cartão.
        cardBorder: '#E2E8F0',
        'cardBorder-dark': '#334155',
        // Texto principal. (claro usa `ink`, escuro usa `ink-darkmode` para
        // não colidir com o token legado `ink.DEFAULT`.)
        'ink-darkmode': '#F8FAFC',
        // Texto secundário/apoio.
        inkMuted: '#475569',
        'inkMuted-dark': '#94A3B8',
        // Marca / CTA laranja MOPP.
        mopp: '#EA580C',
        'mopp-hi': '#F97316', // laranja de alta ênfase no modo escuro
        // Grafite do hero.
        grafite: '#0F172A',
        // Semânticos.
        safe: '#16A34A',
        'safe-dark': '#22C55E',
        warn: '#D97706',
        'warn-dark': '#F59E0B',
        risk: '#DC2626',
        'risk-dark': '#EF4444',

        // ---------------------------------------------------------------
        // Tokens legados (v2–v4). Mantidos para telas ainda não migradas
        // continuarem compilando. Serão removidos quando o código que os
        // referencia for migrado em features posteriores.
        // ---------------------------------------------------------------
        brand: {
          DEFAULT: '#1D4ED8', // azul principal
          dark: '#1E3A8A',
          light: '#3B82F6',
        },
        success: {
          DEFAULT: '#16A34A', // verde acerto
          dark: '#15803D',
        },
        danger: {
          DEFAULT: '#DC2626', // vermelho erro
          dark: '#B91C1C',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F1F5F9',
          border: '#CBD5E1',
        },
        ink: {
          DEFAULT: '#0F172A', // texto principal
          muted: '#475569',
        },
      },
    },
  },
  plugins: [],
};
