import type { ComponentRef } from 'react';
import type { View } from 'react-native';

// Tipo canônico da instância de uma View (host component), aceito por
// captureRef. Todos os cards de compartilhamento (QuestaoShareCard,
// SinalShareCard, GuiaShareCard, StatusAprovadoCard) usam forwardRef<ShareCardRef>
// e lib/share.ts tipa a ref de captura por ele. Mantido num módulo próprio para
// ser a única fonte da verdade, sem acoplar a um card específico.
export type ShareCardRef = ComponentRef<typeof View>;

// Descritor da placa a estampar num card de compartilhamento. Mesma união
// discriminada de QuestaoVisual, repetida aqui para deixar explícito que o card
// aceita rótulo (classe) OU painel (risco + ONU), sem nunca carregar
// nome/classe-em-palavras/descrição (que vazariam a resposta).
export type SharePlaca =
  | { tipo: 'rotulo'; classe: string }
  | { tipo: 'painel'; numeroRisco: string; numeroOnu: string };
