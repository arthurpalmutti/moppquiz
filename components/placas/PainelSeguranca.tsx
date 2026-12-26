import { Line, Rect, Svg, Text as SvgText } from 'react-native-svg';

type PainelSegurancaProps = {
  /** Número de risco (ex.: '33', 'X88', '268'). Fica na metade de cima. */
  numeroRisco: string;
  /** Número ONU de quatro dígitos (ex.: '1203'). Fica na metade de baixo. */
  numeroOnu: string;
  /** Largura do painel (em pixels). Padrão ~160. A altura é proporcional. */
  tamanho?: number;
};

const LARANJA = '#F97316';
const PRETO = '#000000';

/**
 * Painel de segurança laranja (modelo ONU) desenhado em vetor com
 * react-native-svg — crisp em qualquer escala, sem imagem raster.
 *
 * Retângulo laranja (#F97316) com borda preta grossa, divisória horizontal
 * central, o número de risco em negrito na metade superior e o número ONU em
 * negrito na metade inferior. Texto preto de alto contraste.
 *
 * Proporção oficial aproximada: ~40 x 30 (mais largo que alto). A largura é
 * dada por `tamanho`; a altura é 0,75 da largura.
 */
export function PainelSeguranca({
  numeroRisco,
  numeroOnu,
  tamanho = 160,
}: PainelSegurancaProps) {
  const W = tamanho;
  const H = tamanho * 0.75;
  const borda = W * 0.045;
  const meio = H / 2;
  const fontSize = H * 0.3;

  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {/* Fundo laranja. */}
      <Rect x={0} y={0} width={W} height={H} fill={LARANJA} rx={W * 0.02} />
      {/* Borda preta grossa (desenhada por dentro). */}
      <Rect
        x={borda / 2}
        y={borda / 2}
        width={W - borda}
        height={H - borda}
        fill="none"
        stroke={PRETO}
        strokeWidth={borda}
        rx={W * 0.02}
      />
      {/* Divisória horizontal central. */}
      <Line
        x1={borda / 2}
        y1={meio}
        x2={W - borda / 2}
        y2={meio}
        stroke={PRETO}
        strokeWidth={borda * 0.8}
      />
      {/* Número de risco (metade superior). */}
      <SvgText
        x={W / 2}
        y={meio - H * 0.08}
        fill={PRETO}
        fontSize={fontSize}
        fontWeight="bold"
        textAnchor="middle"
      >
        {numeroRisco}
      </SvgText>
      {/* Número ONU (metade inferior). */}
      <SvgText
        x={W / 2}
        y={H - H * 0.14}
        fill={PRETO}
        fontSize={fontSize}
        fontWeight="bold"
        textAnchor="middle"
      >
        {numeroOnu}
      </SvgText>
    </Svg>
  );
}
