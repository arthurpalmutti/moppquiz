import { forwardRef } from 'react';
import { Text, View } from 'react-native';

import type { ShareCardRef } from '@/components/share/DesafioShareCard';
import { FONTE_SUBTITULO, FONTE_TITULO } from '@/src/app/_layout';

type StatusAprovadoCardProps = {
  /** Acertos obtidos no simulado. */
  acertos: number;
  /** Total de questões do simulado. */
  total: number;
  /** Percentual de acerto (já arredondado). */
  percentual: number;
  /** Nome do modo/módulo (ex.: 'Prova completa', 'Produtos Perigosos'). */
  modo: string;
};

// Paleta fixa do card exportado (independente do tema — é uma imagem).
const PAINEL = '#0F172A';
const LARANJA = '#EA580C';
const VERDE = '#22C55E';
const BRANCO = '#FFFFFF';
const CINZA_CLARO = '#CBD5E1';

// Vertical 360x640 (proporção 9:16 de Status). Capturamos 3x maior para boa
// nitidez, já que o react-native-view-shot 6.1.1 não expõe pixelRatio.
const LARGURA = 1080;
const ALTURA = 1920;

/**
 * Card de "Postar no Status" para quem foi aprovado no simulado.
 *
 * Vertical (9:16), visual "painel de bordo" escuro (#0F172A) com laranja
 * (#EA580C) e verde de aprovação (#22C55E), tipografia Oswald.
 * THEME-INDEPENDENTE — é uma imagem exportada, não uma tela.
 *
 * forwardRef para que `captureRef(ref, ...)` mire exatamente nesta View.
 */
export const StatusAprovadoCard = forwardRef<
  ShareCardRef,
  StatusAprovadoCardProps
>(
  function StatusAprovadoCard({ acertos, total, percentual, modo }, ref) {
    return (
      <View
        ref={ref}
        collapsable={false}
        style={{
          width: LARGURA,
          height: ALTURA,
          backgroundColor: PAINEL,
          paddingHorizontal: 96,
          paddingVertical: 140,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Topo: marca + selo da norma. */}
        <View style={{ alignItems: 'center', gap: 32 }}>
          <Text
            style={{
              color: BRANCO,
              fontSize: 72,
              letterSpacing: 4,
              fontFamily: FONTE_TITULO,
            }}
          >
            SIMULADO MOPP
          </Text>
          <View
            style={{
              backgroundColor: LARANJA,
              paddingHorizontal: 44,
              paddingVertical: 18,
              borderRadius: 999,
            }}
          >
            <Text
              style={{
                color: BRANCO,
                fontSize: 34,
                letterSpacing: 1,
                fontFamily: FONTE_SUBTITULO,
              }}
            >
              ATUALIZADO · RES. 1.020/2025
            </Text>
          </View>
        </View>

        {/* Centro: badge verde + placar gigante + módulo + linha de orgulho. */}
        <View style={{ alignItems: 'center', gap: 44 }}>
          <View
            style={{
              backgroundColor: VERDE,
              paddingHorizontal: 56,
              paddingVertical: 26,
              borderRadius: 999,
            }}
          >
            <Text
              style={{
                color: PAINEL,
                fontSize: 54,
                letterSpacing: 2,
                fontFamily: FONTE_TITULO,
              }}
            >
              APROVADO NO SIMULADO
            </Text>
          </View>

          <Text
            style={{
              color: VERDE,
              fontSize: 260,
              lineHeight: 280,
              fontFamily: FONTE_TITULO,
            }}
          >
            {acertos}/{total}
          </Text>
          <Text
            style={{
              color: BRANCO,
              fontSize: 120,
              lineHeight: 130,
              fontFamily: FONTE_TITULO,
            }}
          >
            {percentual}%
          </Text>

          <Text
            style={{
              color: CINZA_CLARO,
              fontSize: 46,
              textAlign: 'center',
              fontFamily: FONTE_SUBTITULO,
            }}
          >
            {modo}
          </Text>
          <Text
            style={{
              color: LARANJA,
              fontSize: 56,
              textAlign: 'center',
              fontFamily: FONTE_TITULO,
            }}
          >
            Rumo ao MOPP na CNH
          </Text>
        </View>

        {/* Rodapé. */}
        <Text
          style={{
            color: CINZA_CLARO,
            fontSize: 34,
            textAlign: 'center',
          }}
        >
          Estude offline e sem anúncios · Simulado MOPP
        </Text>
      </View>
    );
  },
);
