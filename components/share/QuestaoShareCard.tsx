import { forwardRef } from 'react';
import { Text, View } from 'react-native';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import { RotuloRisco } from '@/components/placas/RotuloRisco';
import type { ShareCardRef } from '@/components/share/types';
import { FONTE_SUBTITULO, FONTE_TITULO } from '@/src/app/_layout';
import type { QuestaoVisual } from '@/types';

type QuestaoShareCardProps = {
  /** Enunciado completo da questão (sem recorte). */
  enunciado: string;
  /** As quatro alternativas, na ordem original. */
  alternativas: string[];
  /** Nome do módulo/matéria (ex.: 'Produtos Perigosos'). */
  modulo: string;
  /** Placa opcional exibida acima do enunciado (rótulo ou painel). */
  visual?: QuestaoVisual;
};

// Paleta fixa do card exportado (independente do tema do app — é uma imagem).
const PAINEL = '#0F172A';
const LARANJA = '#EA580C';
const BRANCO = '#FFFFFF';
const CINZA_CLARO = '#CBD5E1';
const CINZA_MEDIO = '#94A3B8';
const CARD_PLACA = '#F8FAFC';
const BORDA_PLACA = '#E2E8F0';

// Largura grande e fixa para nitidez (react-native-view-shot 6.1.1 não expõe
// pixelRatio). A ALTURA é INTRÍNSECA: nunca fixada, para que um enunciado longo
// somado às 4 alternativas jamais corte o rodapé.
const LARGURA = 1080;

// Rótulos das alternativas (A, B, C, D) — nunca indicam a correta.
const LETRAS = ['A', 'B', 'C', 'D'];

/**
 * Card de questão para compartilhar em grupos de WhatsApp.
 *
 * SEMPRE o visual "painel de bordo" escuro (#0F172A) com faixa laranja
 * (#EA580C) e tipografia Oswald — THEME-INDEPENDENTE, pois o resultado é uma
 * imagem exportada, não uma tela.
 *
 * REGRA CRÍTICA (não vazar a resposta): as props deste card não incluem o
 * índice da alternativa certa nem o texto de explicação, e ele NUNCA marca
 * nenhuma alternativa como correta. Mostra apenas o selo, o módulo, a placa
 * (quando houver), o enunciado integral, as 4 alternativas rotuladas A–D e o
 * convite final.
 *
 * forwardRef para que `captureRef(ref, ...)` mire exatamente nesta View.
 */
export const QuestaoShareCard = forwardRef<
  ShareCardRef,
  QuestaoShareCardProps
>(function QuestaoShareCard({ enunciado, alternativas, modulo, visual }, ref) {
  return (
    <View
      ref={ref}
      collapsable={false}
      style={{
        width: LARGURA,
        backgroundColor: PAINEL,
        paddingHorizontal: 72,
        paddingVertical: 80,
        gap: 48,
      }}
    >
      {/* Topo: selo laranja + módulo discreto. */}
      <View style={{ alignItems: 'center', gap: 20 }}>
        <View
          style={{
            backgroundColor: LARANJA,
            paddingHorizontal: 40,
            paddingVertical: 18,
            borderRadius: 999,
          }}
        >
          <Text
            style={{
              color: BRANCO,
              fontSize: 44,
              letterSpacing: 2,
              fontFamily: FONTE_TITULO,
            }}
          >
            QUESTÃO DO MOPP
          </Text>
        </View>
        <Text
          style={{
            color: CINZA_MEDIO,
            fontSize: 32,
            letterSpacing: 1,
            fontFamily: FONTE_SUBTITULO,
          }}
        >
          {modulo}
        </Text>
      </View>

      {/* Placa opcional dentro de um card claro para contraste. */}
      {visual ? (
        <View style={{ alignItems: 'center' }}>
          <View
            style={{
              backgroundColor: CARD_PLACA,
              borderColor: BORDA_PLACA,
              borderWidth: 2,
              borderRadius: 32,
              paddingHorizontal: 48,
              paddingVertical: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {visual.tipo === 'rotulo' ? (
              <RotuloRisco classe={visual.classe} tamanho={420} />
            ) : (
              <PainelSeguranca
                numeroRisco={visual.numeroRisco}
                numeroOnu={visual.numeroOnu}
                tamanho={500}
              />
            )}
          </View>
        </View>
      ) : null}

      {/* Enunciado completo. */}
      <Text
        style={{
          color: BRANCO,
          fontSize: 46,
          lineHeight: 62,
          fontFamily: FONTE_SUBTITULO,
        }}
      >
        {enunciado}
      </Text>

      {/* Alternativas A–D, bem espaçadas (sem marcar a correta). */}
      <View style={{ gap: 28 }}>
        {alternativas.map((alternativa, index) => (
          <View
            key={index}
            style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 20 }}
          >
            <Text
              style={{
                color: LARANJA,
                fontSize: 40,
                lineHeight: 52,
                fontFamily: FONTE_TITULO,
              }}
            >
              {LETRAS[index] ?? '•'}
            </Text>
            <Text
              style={{
                flex: 1,
                color: CINZA_CLARO,
                fontSize: 40,
                lineHeight: 52,
              }}
            >
              {alternativa}
            </Text>
          </View>
        ))}
      </View>

      {/* Convite final + rodapé. */}
      <View style={{ gap: 20 }}>
        <Text
          style={{
            color: BRANCO,
            fontSize: 40,
            lineHeight: 52,
            textAlign: 'center',
            fontFamily: FONTE_TITULO,
          }}
        >
          Essa cai na prova do DETRAN. Qual você marcaria?
        </Text>
        <Text
          style={{
            color: CINZA_MEDIO,
            fontSize: 30,
            textAlign: 'center',
          }}
        >
          Simulado MOPP · Estude sem internet
        </Text>
      </View>
    </View>
  );
});
