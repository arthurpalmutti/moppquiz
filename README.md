# Simulado MOPP

Aplicativo mobile (React Native + Expo) para estudo da prova do MOPP
(Movimentação Operacional de Produtos Perigosos). Funciona totalmente
offline, sem backend.

## Stack

- Expo (managed workflow, SDK 58) + TypeScript
- Expo Router (roteamento por arquivos)
- NativeWind v4 (Tailwind CSS v3)
- AsyncStorage (histórico e erros locais)
- react-native-purchases (RevenueCat) para o modelo freemium

## Requisitos

- Node.js 20+
- npm

## Instalação

```bash
npm install
```

> O projeto usa `legacy-peer-deps=true` (via `.npmrc`) por causa do skew de
> peer dependencies entre `react` e `react-dom` na SDK 58.

## Rodando em desenvolvimento

```bash
npm start          # inicia o Metro / Expo Dev Server
npm run android    # abre no Android
```

## Verificação

```bash
npm run typecheck              # tsc --noEmit
npx expo config --type public  # resolve o app.json
```

## Estrutura

```
app/                 # rotas (Expo Router)
  _layout.tsx        # Stack raiz + SafeAreaProvider + PaywallProvider
  (tabs)/            # abas: Início, Simulados, Placas, Ajustes
  quiz/[id].tsx      # tela do simulado (rota dinâmica)
  resultado.tsx      # tela de resultado
components/           # componentes reutilizáveis
```

> Este README será expandido na FEAT-004.
