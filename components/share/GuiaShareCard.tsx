import { forwardRef } from 'react';
import { Text, View } from 'react-native';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import type { ShareCardRef } from '@/components/share/types';
import { FONTE_SUBTITULO, FONTE_TITULO } from '@/src/app/_layout';

type GuiaShareCardProps = {
  /** Título do card do guia. */
  titulo: string;
  /** Bullets curtos do card. */
  bullets: string[];
  /** Macete de prova, renderizado na caixa "Dica de Prova" (opcional). */
  macete?: string;
  /** Nome do módulo do guia (ex.: 'Como ler as placas'). */
  modulo: string;
  /** Painel de segurança inline opcional (ex.: card 'O painel laranja'). */
  painel?: { numeroRisco: string; numeroOnu: string };
};

// Paleta fixa do card exportado (independente do tema do app — é uma imagem).
const PAINEL = '#0F172A';
const LARANJA = '#EA580C';
const BRANCO = '#FFFFFF';
const CINZA_CLARO = '#CBD5E1';
const CINZA_MEDIO = '#94A3B8';
const CARD_PLACA = '#F8FAFC';
const BORDA_PLACA = '#E2E8F0';
// Caixa "Dica de Prova": fundo amarelo suave + texto escuro fixo.
const DICA_FUNDO = '#FEF9C3';
const DICA_TEXTO = '#0F172A';

// Largura grande e fixa para nitidez; altura intrínseca (nunca fixada), para
// que um card com 4 bullets + macete nunca corte o rodapé.
const LARGURA = 1080;

/**
 * Card de resumo do Guia Rápido para compartilhar em grupos de WhatsApp.
 *
 * SEMPRE o visual "painel de bordo" escuro (#0F172A) com faixa laranja
 * (#EA580C) e tipografia Oswald — THEME-INDEPENDENTE.
 *
 * Observação de rótulo: na tela o macete aparece sob "Macete de Prova"; aqui, a
 * pedido da spec, a caixa é rotulada "Dica de Prova".
 *
 * forwardRef para que `captureRef(ref, ...)` mire exatamente nesta View.
 */
export const GuiaShareCard = forwardRef<ShareCardRef, GuiaShareCardProps>(
  function GuiaShareCard({ titulo, bullets, macete, modulo, painel }, ref) {
    return (
      <View
        ref={ref}
        collapsable={false}
        style={{
          width: LARGURA,
          backgroundColor: PAINEL,
          paddingHorizontal: 72,
          paddingVertical: 80,
          gap: 44,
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
              RESUMO · MOPP 2025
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

        {/* Título do card. */}
        <Text
          style={{
            color: BRANCO,
            fontSize: 56,
            lineHeight: 68,
            fontFamily: FONTE_TITULO,
          }}
        >
          {titulo}
        </Text>

        {/* Bullets. */}
        <View style={{ gap: 24 }}>
          {bullets.map((bullet, index) => (
            <View
              key={index}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 20 }}
            >
              <Text
                style={{
                  color: LARANJA,
                  fontSize: 42,
                  lineHeight: 54,
                }}
              >
                •
              </Text>
              <Text
                style={{
                  flex: 1,
                  color: CINZA_CLARO,
                  fontSize: 40,
                  lineHeight: 54,
                }}
              >
                {bullet}
              </Text>
            </View>
          ))}
        </View>

        {/* Painel inline opcional dentro de um card claro. */}
        {painel ? (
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
              <PainelSeguranca
                numeroRisco={painel.numeroRisco}
                numeroOnu={painel.numeroOnu}
                tamanho={460}
              />
            </View>
          </View>
        ) : null}

        {/* Caixa "Dica de Prova" com o macete (se houver). */}
        {macete ? (
          <View
            style={{
              backgroundColor: DICA_FUNDO,
              borderRadius: 28,
              paddingHorizontal: 44,
              paddingVertical: 36,
              gap: 12,
            }}
          >
            <Text
              style={{
                color: DICA_TEXTO,
                fontSize: 34,
                letterSpacing: 1,
                fontFamily: FONTE_TITULO,
              }}
            >
              DICA DE PROVA
            </Text>
            <Text
              style={{
                color: DICA_TEXTO,
                fontSize: 40,
                lineHeight: 54,
              }}
            >
              {macete}
            </Text>
          </View>
        ) : null}

        {/* Rodapé. */}
        <Text
          style={{
            color: CINZA_MEDIO,
            fontSize: 30,
            textAlign: 'center',
          }}
        >
          Material útil pra prova · Simulado MOPP
        </Text>
      </View>
    );
  },
);
