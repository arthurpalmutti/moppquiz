import { forwardRef } from 'react';
import { Text, View } from 'react-native';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import { RotuloRisco } from '@/components/placas/RotuloRisco';
import type { SharePlaca, ShareCardRef } from '@/components/share/types';
import { FONTE_TITULO } from '@/src/app/_layout';

type SinalShareCardProps = {
  /** Placa real a estampar (rótulo por classe OU painel risco + ONU). */
  placa: SharePlaca;
};

// Paleta fixa do card exportado (independente do tema do app — é uma imagem).
const PAINEL = '#0F172A';
const LARANJA = '#EA580C';
const BRANCO = '#FFFFFF';
const CINZA_MEDIO = '#94A3B8';
const CARD_PLACA = '#F8FAFC';
const BORDA_PLACA = '#E2E8F0';

// Largura grande e fixa para nitidez; altura intrínseca (nunca fixada).
const LARGURA = 1080;

/**
 * Card de sinalização para compartilhar em grupos de WhatsApp.
 *
 * SEMPRE o visual "painel de bordo" escuro (#0F172A) com faixa laranja
 * (#EA580C) e tipografia Oswald — THEME-INDEPENDENTE.
 *
 * REGRA CRÍTICA (não vazar a resposta): mostra APENAS a placa real dentro de um
 * card claro, o selo e o convite. NUNCA renderiza o nome da placa, a classe em
 * palavras, exemplos ou descrição. Os componentes RotuloRisco/PainelSeguranca
 * desenham só os códigos oficiais da placa física, que o público precisa
 * interpretar.
 *
 * forwardRef para que `captureRef(ref, ...)` mire exatamente nesta View.
 */
export const SinalShareCard = forwardRef<ShareCardRef, SinalShareCardProps>(
  function SinalShareCard({ placa }, ref) {
    return (
      <View
        ref={ref}
        collapsable={false}
        style={{
          width: LARGURA,
          backgroundColor: PAINEL,
          paddingHorizontal: 72,
          paddingVertical: 96,
          alignItems: 'center',
          gap: 64,
        }}
      >
        {/* Selo laranja no topo. */}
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
            SINALIZAÇÃO · MOPP
          </Text>
        </View>

        {/* Placa grande, centralizada, dentro de um card claro. */}
        <View
          style={{
            backgroundColor: CARD_PLACA,
            borderColor: BORDA_PLACA,
            borderWidth: 2,
            borderRadius: 40,
            paddingHorizontal: 72,
            paddingVertical: 72,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {placa.tipo === 'rotulo' ? (
            <RotuloRisco classe={placa.classe} tamanho={560} />
          ) : (
            <PainelSeguranca
              numeroRisco={placa.numeroRisco}
              numeroOnu={placa.numeroOnu}
              tamanho={660}
            />
          )}
        </View>

        {/* Convite final + rodapé. */}
        <View style={{ alignItems: 'center', gap: 24 }}>
          <Text
            style={{
              color: BRANCO,
              fontSize: 44,
              lineHeight: 58,
              textAlign: 'center',
              fontFamily: FONTE_TITULO,
            }}
          >
            Cai na prova do MOPP. Você sabe o que essa sinalização indica?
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
  },
);
