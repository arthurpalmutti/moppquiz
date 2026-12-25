/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './hooks/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // High-contrast palette for the truck-driver audience.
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
