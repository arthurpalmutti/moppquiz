import { type ComponentRef, forwardRef } from 'react';
import { Text, View } from 'react-native';

import { PainelSeguranca } from '@/components/placas/PainelSeguranca';
import { RotuloRisco } from '@/components/placas/RotuloRisco';
import { FONTE_SUBTITULO, FONTE_TITULO } from '@/src/app/_layout';

// Tipo da instância de uma View (host component), aceito por captureRef.
export type ShareCardRef = ComponentRef<typeof View>;

// Descritor da placa a estampar no card. Mesma união discriminada de
// QuestaoVisual, mas repetida localmente para deixar explícito que o card de
// compartilhamento aceita rótulo (classe) OU painel (risco + ONU).
export type DesafioPlaca =
  | { tipo: 'rotulo'; classe: string }
  | { tipo: 'painel'; numeroRisco: string; numeroOnu: string };

type DesafioShareCardProps = {
  /** Placa real a exibir dentro do card branco (sem revelar a resposta). */
  placa: DesafioPlaca;
  /** Texto do desafio (enunciado da questão ou frase genérica da aba Sinais). */
  desafio: string;
};

// Paleta fixa do card exportado (independente do tema do app — é uma imagem).
const PAINEL = '#0F172A';
const LARANJA = '#EA580C';
const BRANCO = '#FFFFFF';
const CINZA_CLARO = '#CBD5E1';
const CARD_PLACA = '#F8FAFC';
const BORDA_PLACA = '#E2E8F0';

// Lado do card quadrado/4:5. 1080 é a largura padrão de imagem de WhatsApp;
// capturamos na resolução nativa da view (sem pixelRatio, que o
// react-native-view-shot 6.1.1 não expõe), então usamos uma base grande.
const LARGURA = 1080;
const ALTURA = 1350; // 4:5

/**
 * Card de desafio para compartilhar em grupos de WhatsApp.
 *
 * SEMPRE o visual "painel de bordo" escuro (#0F172A) com faixa laranja
 * (#EA580C) e título em Oswald — THEME-INDEPENDENTE, pois o resultado é uma
 * imagem exportada, não uma tela.
 *
 * REGRA CRÍTICA (não vazar a resposta): mostra APENAS a placa real dentro de um
 * card branco, o texto do desafio e o rodapé. NUNCA renderiza o nome da classe,
 * o produto ou o gabarito. Os componentes RotuloRisco/PainelSeguranca desenham
 * só os códigos oficiais presentes na placa física, que o público precisa
 * interpretar.
 *
 * forwardRef para que `captureRef(ref, ...)` mire exatamente nesta View.
 */
export const DesafioShareCard = forwardRef<ShareCardRef, DesafioShareCardProps>(
  function DesafioShareCard({ placa, desafio }, ref) {
    return (
      <View
        ref={ref}
        collapsable={false}
        style={{
          width: LARGURA,
          height: ALTURA,
          backgroundColor: PAINEL,
          paddingHorizontal: 72,
          paddingVertical: 80,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Selo laranja no topo. */}
        <View style={{ alignItems: 'center', gap: 24 }}>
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
              DESAFIO DO MOPP
            </Text>
          </View>
        </View>

        {/* Placa real dentro de um card branco nítido. */}
        <View
          style={{
            backgroundColor: CARD_PLACA,
            borderColor: BORDA_PLACA,
            borderWidth: 2,
            borderRadius: 40,
            paddingHorizontal: 56,
            paddingVertical: 56,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {placa.tipo === 'rotulo' ? (
            <RotuloRisco classe={placa.classe} tamanho={520} />
          ) : (
            <PainelSeguranca
              numeroRisco={placa.numeroRisco}
              numeroOnu={placa.numeroOnu}
              tamanho={620}
            />
          )}
        </View>

        {/* Texto do desafio + rodapé. */}
        <View style={{ alignItems: 'center', gap: 28 }}>
          <Text
            style={{
              color: BRANCO,
              fontSize: 48,
              lineHeight: 60,
              textAlign: 'center',
              fontFamily: FONTE_SUBTITULO,
            }}
          >
            {desafio}
          </Text>
          <Text
            style={{
              color: CINZA_CLARO,
              fontSize: 30,
              textAlign: 'center',
            }}
          >
            Simulado MOPP · Baixe grátis na Play Store
          </Text>
        </View>
      </View>
    );
  },
);

// Frase genérica usada quando o desafio parte da aba Sinais (sem enunciado).
export const DESAFIO_SINAIS_PADRAO =
  'Duvido a turma acertar o que indica essa sinalização na prova do MOPP!';
