# Simulado MOPP

Aplicativo mobile (React Native + Expo) para estudo da prova do MOPP
(Movimentação Operacional de Produtos Perigosos). Funciona totalmente
offline, sem backend: questões e placas são empacotadas no app e o histórico
fica no dispositivo.

## Stack

- Expo (managed workflow, SDK 58) + TypeScript
- Expo Router (roteamento por arquivos, rotas em `src/app/`)
- NativeWind v4 (Tailwind CSS v3)
- AsyncStorage (histórico e erros locais)
- react-native-purchases (RevenueCat) para o modelo freemium

## Requisitos

- Node.js 20+
- npm
- Fluxo `@expo/agent-cli` para instalar pacotes e validar o projeto
- Conta Expo (apenas para builds na nuvem com EAS)

## Instalação

```bash
npm install
```

> O projeto usa `legacy-peer-deps=true` (via `.npmrc`) por causa do skew de
> peer dependencies entre `react` e `react-dom` na SDK 58.

> Pacotes adicionais devem ser instalados com
> `npx @expo/agent-cli install <pacote>`, que resolve a versão compatível com
> a SDK. Não use `npm/yarn/pnpm/bun add` diretamente.

## Rodando em desenvolvimento

```bash
npx expo start                      # inicia o Metro / Expo Dev Server
npx @expo/agent-cli dev --android   # coloca o app num dispositivo/emulador
```

## NativeWind / Tailwind

NativeWind 4.x exige **Tailwind CSS v3** (fixado em `tailwindcss@3.4.x`). Não
atualize para o Tailwind v4: ele não é compatível com a versão atual do
NativeWind.

## Estrutura (Expo Router)

Toda rota vive em `src/app/`; cada arquivo ali é uma tela e os `_layout.tsx`
definem os navegadores. Código que não é rota (componentes, hooks, libs,
tipos) fica **fora** de `src/app/`.

```
src/app/
  _layout.tsx        # Stack raiz + SafeAreaProvider + PaywallProvider (+ PaywallModal)
  (tabs)/            # abas: Início, Simulados, Placas, Ajustes
  quiz/[id].tsx      # tela do simulado (rota dinâmica: rapido | completo | materia)
  resultado.tsx      # tela de resultado
components/           # UI reutilizável (Flashcard, PaywallModal, PrimaryButton, ...)
hooks/                # useProStatus (RevenueCat + fallback de dev)
lib/                  # storage, quiz (seleção/pontuação), purchases (ids)
types/                # interfaces
assets/data/          # questoes/ (um JSON por matéria + visuais.json), placas.json
assets/images/placas/ # PNGs oficiais dos rótulos de risco (opcional; ver abaixo)
```

### Placas de risco (imagens oficiais)

Os rótulos de risco (losangos ABNT NBR 7500) são desenhados em **SVG/vetor**
por `components/placas/RotuloRisco.tsx`, então o app funciona sem nenhuma
imagem. É possível, opcionalmente, substituir o losango por um **PNG oficial**
por classe:

- Local dos arquivos: `assets/images/placas/`.
- Nomes exatos (15 arquivos): `classe_1.png`, `classe_2_1.png`,
  `classe_2_2.png`, `classe_2_3.png`, `classe_3.png`, `classe_4_1.png`,
  `classe_4_2.png`, `classe_4_3.png`, `classe_5_1.png`, `classe_5_2.png`,
  `classe_6_1.png`, `classe_6_2.png`, `classe_7.png`, `classe_8.png`,
  `classe_9.png` (a classe `4.1` vira `classe_4_1.png`, etc.).
- Recomendado: PNG quadrado ~512x512, fundo transparente ou branco, exibido
  com `resizeMode="contain"`.

Para ativar: coloque os PNGs no diretório e **descomente** as linhas
`require(...)` correspondentes em `components/placas/rotuloImagens.ts`. O
React Native exige caminhos literais estáticos no `require()` de imagens, e um
`require()` de arquivo inexistente quebra o bundler — por isso o mapa começa
vazio e, enquanto não houver PNG, o app renderiza o fallback em SVG corrigido.
Detalhes em `assets/images/placas/README.md`.

## Freemium e fallback de desenvolvimento

O acesso Pro é controlado por `hooks/useProStatus.ts` sobre o RevenueCat.
Conteúdo com `isFree: false` (parte dos simulados, matérias e placas) abre o
`PaywallModal` quando o usuário não é Pro.

**Fallback de desenvolvimento.** Quando **não há chave de API** configurada ou
quando o app roda em `__DEV__`, o hook ignora o SDK e guarda o status Pro numa
flag do AsyncStorage (`@mopp/pro_dev`). Assim os fluxos de compra e restauração
funcionam sem credenciais reais: "Assinar" grava a flag e libera o Pro,
"Restaurar compra" lê a flag.

**Configurando a chave real do RevenueCat.** Preencha o bloco `extra` do
`app.json`:

```json
"extra": {
  "revenuecat": {
    "apiKey": "<sua_chave_android_do_revenuecat>",
    "entitlement": "pro",
    "offering": "default",
    "package": "passe_90_dias"
  }
}
```

Em produção, prefira injetar a chave via EAS (variável/secret) em vez de
versioná-la. O produto comercializado é o **Passe 90 dias**, por R$ 29,90, que
ativa o entitlement `pro`.

## Verificação

```bash
npx @expo/agent-cli typecheck       # tsc --noEmit
npx @expo/agent-cli lint
npx expo config --type public       # resolve o app.json
```

## Build de produção (Android)

Builds nativos rodam na nuvem via EAS (precisam de conta Expo). O perfil
`production` do `eas.json` gera um **Android App Bundle (.aab)** para a Play
Store, com `appVersionSource: "remote"` e `autoIncrement`.

```bash
npx eas-cli@latest build -p android --profile production   # gera o .aab
npx eas-cli@latest submit -p android --profile production   # envia à Play Store
```

Para o submit, aponte `submit.production.android.serviceAccountKeyPath` no
`eas.json` para o JSON da sua service account do Google Play.

## Modos de simulado

- **Simulado Rápido**: 10 questões.
- **Prova Completa**: pede 30 questões, mas é **limitada ao total disponível**
  no app (não há duplicação de questões).
- **Por Matéria**: todas as questões da matéria escolhida.
