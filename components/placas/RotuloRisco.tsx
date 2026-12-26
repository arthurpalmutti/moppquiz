import type { ReactElement } from 'react';
import { Image } from 'react-native';
import {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  Path,
  Polygon,
  Rect,
  Svg,
  Text as SvgText,
} from 'react-native-svg';

import { PLACA_IMAGENS } from '@/components/placas/rotuloImagens';

type RotuloRiscoProps = {
  /** Classe/subclasse da placa (ex.: '1', '2.1', '4.3', '6.1', '9'). */
  classe: string;
  /** Subclasse opcional; se omitida, deriva-se de `classe`. */
  subclasse?: string;
  /** Lado do quadrado (em pixels). Padrão ~160. Toda a geometria escala disso. */
  tamanho?: number;
};

// Cores oficiais (aproximação ABNT NBR 7500 / modelo ONU).
const LARANJA = '#F97316';
const VERMELHO = '#DC2626';
const VERDE = '#16A34A';
const AZUL = '#2563EB';
const AMARELO = '#FACC15';
const BRANCO = '#FFFFFF';
const PRETO = '#000000';

/**
 * Rótulo de risco oficial (losango ABNT NBR 7500) desenhado inteiramente em
 * vetor com react-native-svg — nenhuma imagem raster, nenhum ImageBackground.
 *
 * O losango é um quadrado girado 45° (apoiado num vértice). Desenha-se:
 *  - a borda externa grossa preta,
 *  - uma linha fina interna (moldura dupla característica do rótulo),
 *  - o número da classe no vértice inferior,
 *  - um pictograma vetorial reconhecível na metade superior,
 *  - a(s) cor(es) oficial(is) de fundo da classe.
 *
 * Para rótulos bicolores (ex.: 4.2 branco/vermelho, 5.2 vermelho/amarelo,
 * 7 amarelo/branco, 8 branco/preto, 9 listras) o fundo é recortado pela própria
 * diagonal do losango usando polígonos de meia-altura.
 */
export function RotuloRisco({ classe, subclasse, tamanho = 160 }: RotuloRiscoProps) {
  const chave = subclasse ?? classe;
  const S = tamanho;

  // Se houver um PNG oficial registrado para esta classe, renderiza a imagem
  // (resizeMode "contain") e sai. Caso contrário, cai no fallback em SVG.
  const fonte = PLACA_IMAGENS[chave];
  if (fonte !== undefined) {
    return (
      <Image
        source={fonte}
        resizeMode="contain"
        style={{ width: S, height: S }}
        accessibilityIgnoresInvertColors
      />
    );
  }

  const C = S / 2; // centro

  // Vértices do losango (quadrado girado 45°), com pequena margem para a borda.
  const m = S * 0.04;
  const top = { x: C, y: m };
  const right = { x: S - m, y: C };
  const bottom = { x: C, y: S - m };
  const left = { x: m, y: C };
  const losangoPts = `${top.x},${top.y} ${right.x},${right.y} ${bottom.x},${bottom.y} ${left.x},${left.y}`;

  const corBorda = PRETO;
  const larguraBorda = S * 0.04;
  const larguraInterna = S * 0.012;

  // Linha interna fina: losango menor, concêntrico.
  const mi = S * 0.1;
  const innerPts = `${C},${mi} ${S - mi},${C} ${C},${S - mi} ${mi},${C}`;

  // Posição do número da classe (dentro da moldura interna, acima do vértice
  // inferior). numeroY é a baseline do texto; mantido acima de (S - mi) para
  // que o número nunca cruze a borda externa.
  const numeroSize = S * 0.12;
  const numeroY = S - mi - S * 0.045;

  // Cor do número e do pictograma, conforme o contraste do fundo inferior.
  const info = CLASSES[chave] ?? CLASSES.default;
  const corNumero = info.corNumero ?? PRETO;

  return (
    <Svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
      <Defs>
        {/* Clip compartilhado: tudo que for recortado por este losango interno
            (fundos bicolores, listras e pictogramas) jamais vaza da borda. */}
        <ClipPath id="losangoFill">
          <Polygon points={innerPts} />
        </ClipPath>
      </Defs>

      {/* Fundo do losango (sólido ou bicolor), recortado pelo contorno. */}
      <Fundo info={info} C={C} top={top} right={right} bottom={bottom} left={left} />

      {/* Contorno externo grosso. */}
      <Polygon
        points={losangoPts}
        fill="none"
        stroke={corBorda}
        strokeWidth={larguraBorda}
        strokeLinejoin="round"
      />
      {/* Moldura fina interna. */}
      <Polygon
        points={innerPts}
        fill="none"
        stroke={corBorda}
        strokeWidth={larguraInterna}
        strokeLinejoin="round"
      />

      {/* Pictograma na metade superior, recortado pelo losango interno. */}
      <G clipPath="url(#losangoFill)">{info.pictograma(S)}</G>

      {/* Número da classe/subclasse, dentro da moldura interna. */}
      <SvgText
        x={C}
        y={numeroY}
        fill={corNumero}
        fontSize={numeroSize}
        fontWeight="bold"
        textAnchor="middle"
      >
        {chave}
      </SvgText>
      {/* Sublinhado do número (classe 9). */}
      {info.numeroSublinhado ? (
        <Line
          x1={C - numeroSize * 0.4}
          y1={numeroY + numeroSize * 0.12}
          x2={C + numeroSize * 0.4}
          y2={numeroY + numeroSize * 0.12}
          stroke={corNumero}
          strokeWidth={S * 0.012}
        />
      ) : null}
    </Svg>
  );
}

// --- Fundo do losango -------------------------------------------------------

type Ponto = { x: number; y: number };

type FundoInfo = {
  // Cor única (losango inteiro) OU cores superior/inferior para bicolor.
  cor?: string;
  corTopo?: string;
  corBase?: string;
  // 'listras' => classe 9 (7 listras verticais pretas na metade superior).
  padrao?: 'listras';
  corNumero?: string;
  // Número da classe sublinhado (classe 9).
  numeroSublinhado?: boolean;
  pictograma: (S: number) => ReactElement;
};

function Fundo({
  info,
  C,
  top,
  right,
  bottom,
  left,
}: {
  info: FundoInfo;
  C: number;
  top: Ponto;
  right: Ponto;
  bottom: Ponto;
  left: Ponto;
}) {
  const losangoPts = `${top.x},${top.y} ${right.x},${right.y} ${bottom.x},${bottom.y} ${left.x},${left.y}`;

  if (info.padrao === 'listras') {
    // Classe 9: metade superior com 7 listras verticais pretas; metade inferior
    // branca. Tudo é recortado pelo losango interno (losangoFill) para não
    // vazar fora do contorno; as listras ficam ainda recortadas ao triângulo
    // superior.
    const nListras = 7;
    const topoPts = `${left.x},${C} ${top.x},${top.y} ${right.x},${C}`;
    const faixa = (right.x - left.x) / (nListras * 2 - 1);
    const listras: ReactElement[] = [];
    for (let i = 0; i < nListras; i++) {
      const x = left.x + faixa * (i * 2);
      listras.push(
        <Rect key={i} x={x} y={top.y} width={faixa} height={C} fill={PRETO} />,
      );
    }
    return (
      <G clipPath="url(#losangoFill)">
        <Polygon points={losangoPts} fill={BRANCO} />
        <Defs>
          <ClipPath id="topo9">
            <Polygon points={topoPts} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#topo9)">{listras}</G>
      </G>
    );
  }

  if (info.corTopo && info.corBase) {
    // Bicolor: triângulo superior e inferior do losango, recortados pelo
    // losango interno para que as cores não ultrapassem a borda.
    const topoPts = `${left.x},${C} ${top.x},${top.y} ${right.x},${C}`;
    const basePts = `${left.x},${C} ${bottom.x},${bottom.y} ${right.x},${C}`;
    return (
      <G clipPath="url(#losangoFill)">
        <Polygon points={topoPts} fill={info.corTopo} />
        <Polygon points={basePts} fill={info.corBase} />
      </G>
    );
  }

  return <Polygon points={losangoPts} fill={info.cor ?? BRANCO} />;
}

// --- Pictogramas ------------------------------------------------------------
// Todos desenhados na metade superior do losango, centrados em x = S/2.
// Cores escolhidas para contraste com o fundo de cada classe.

// Explosão (classe 1): estrela irregular de pontas.
function Explosao(S: number, cor: string): ReactElement {
  const cx = S / 2;
  const cy = S * 0.36;
  const r = S * 0.18;
  const pts: string[] = [];
  const pontas = 10;
  for (let i = 0; i < pontas * 2; i++) {
    const ang = (Math.PI * i) / pontas - Math.PI / 2;
    const raio = i % 2 === 0 ? r : r * 0.5;
    pts.push(`${cx + raio * Math.cos(ang)},${cy + raio * Math.sin(ang)}`);
  }
  return <Polygon points={pts.join(' ')} fill={cor} />;
}

// Chama (classes 2.1, 3, 4.x, 5.2): silhueta de fogo.
function Chama(S: number, cor: string): ReactElement {
  const cx = S / 2;
  const base = S * 0.5;
  const top = S * 0.2;
  const w = S * 0.14;
  const d = `M ${cx} ${top}
    C ${cx + w} ${top + S * 0.08}, ${cx + w * 0.4} ${top + S * 0.12}, ${cx + w * 0.9} ${base - S * 0.02}
    C ${cx + w * 1.2} ${base}, ${cx - w * 1.2} ${base}, ${cx - w * 0.6} ${base - S * 0.08}
    C ${cx - w * 1.3} ${base - S * 0.14}, ${cx - w * 0.2} ${base - S * 0.18}, ${cx} ${top} Z`;
  return <Path d={d} fill={cor} />;
}

// Cilindro de gás (classe 2.2).
function Cilindro(S: number, cor: string): ReactElement {
  const cx = S / 2;
  const topo = S * 0.2;
  const w = S * 0.1;
  const altura = S * 0.26;
  return (
    <G>
      <Rect
        x={cx - w / 2}
        y={topo + S * 0.03}
        width={w}
        height={altura}
        rx={w * 0.4}
        fill={cor}
      />
      <Rect x={cx - w * 0.18} y={topo} width={w * 0.36} height={S * 0.05} fill={cor} />
    </G>
  );
}

// Caveira e ossos cruzados (classes 2.3, 6.1).
function Caveira(S: number, cor: string, ossos: boolean): ReactElement {
  const cx = S / 2;
  const cy = S * 0.33;
  const r = S * 0.1;
  return (
    <G>
      {ossos ? (
        <G stroke={cor} strokeWidth={S * 0.03} strokeLinecap="round">
          <Line x1={cx - r} y1={cy + r} x2={cx + r} y2={cy + r * 2.2} />
          <Line x1={cx + r} y1={cy + r} x2={cx - r} y2={cy + r * 2.2} />
        </G>
      ) : null}
      <Circle cx={cx} cy={cy} r={r} fill={cor} />
      {/* olhos e nariz vazados */}
      <Circle cx={cx - r * 0.4} cy={cy - r * 0.1} r={r * 0.22} fill={BRANCO} />
      <Circle cx={cx + r * 0.4} cy={cy - r * 0.1} r={r * 0.22} fill={BRANCO} />
      <Polygon
        points={`${cx},${cy + r * 0.2} ${cx - r * 0.18},${cy + r * 0.5} ${cx + r * 0.18},${cy + r * 0.5}`}
        fill={BRANCO}
      />
    </G>
  );
}

// Chama sobre círculo (classe 5.1 — oxidante).
function ChamaCirculo(S: number, cor: string): ReactElement {
  const cx = S / 2;
  const cy = S * 0.33;
  const r = S * 0.11;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={cor} strokeWidth={S * 0.02} />
      {Chama(S, cor)}
    </G>
  );
}

// Biohazard simplificado (classe 6.2): círculo central + 3 anéis.
function Biohazard(S: number, cor: string): ReactElement {
  const cx = S / 2;
  const cy = S * 0.34;
  const r = S * 0.05;
  const anel = (ang: number) => {
    const dx = Math.cos(ang) * r * 1.9;
    const dy = Math.sin(ang) * r * 1.9;
    return (
      <Circle
        key={ang}
        cx={cx + dx}
        cy={cy + dy}
        r={r * 1.3}
        fill="none"
        stroke={cor}
        strokeWidth={S * 0.02}
      />
    );
  };
  return (
    <G>
      {anel(-Math.PI / 2)}
      {anel(Math.PI / 6)}
      {anel((5 * Math.PI) / 6)}
      <Circle cx={cx} cy={cy} r={r * 0.8} fill={cor} />
    </G>
  );
}

// Trevo radioativo (classe 7).
function Radioativo(S: number, cor: string): ReactElement {
  const cx = S / 2;
  const cy = S * 0.32;
  const r = S * 0.13;
  const setor = (inicio: number) => {
    const a0 = inicio;
    const a1 = inicio + Math.PI / 3; // 60°
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`;
  };
  return (
    <G>
      <Path d={setor(-Math.PI / 2)} fill={cor} />
      <Path d={setor(-Math.PI / 2 + (2 * Math.PI) / 3)} fill={cor} />
      <Path d={setor(-Math.PI / 2 + (4 * Math.PI) / 3)} fill={cor} />
      <Circle cx={cx} cy={cy} r={r * 0.28} fill={cor} />
      <Circle cx={cx} cy={cy} r={r * 0.14} fill={BRANCO} />
    </G>
  );
}

// Corrosivo (classe 8): dois tubos gotejando sobre uma mão e uma barra.
function Corrosivo(S: number): ReactElement {
  const cxEsq = S * 0.38;
  const cxDir = S * 0.6;
  const topo = S * 0.24;
  return (
    <G stroke={PRETO} fill={PRETO}>
      {/* tubos de ensaio inclinados */}
      <Rect x={cxEsq - S * 0.05} y={topo} width={S * 0.05} height={S * 0.1} fill={PRETO} />
      <Rect x={cxDir} y={topo} width={S * 0.05} height={S * 0.1} fill={PRETO} />
      {/* gotas */}
      <Line x1={cxEsq - S * 0.02} y1={topo + S * 0.1} x2={cxEsq - S * 0.02} y2={topo + S * 0.18} strokeWidth={S * 0.02} />
      <Line x1={cxDir + S * 0.02} y1={topo + S * 0.1} x2={cxDir + S * 0.02} y2={topo + S * 0.18} strokeWidth={S * 0.02} />
      {/* superfície atingida (barra) e mão (linha) */}
      <Rect x={S * 0.26} y={topo + S * 0.2} width={S * 0.16} height={S * 0.03} fill={PRETO} />
      <Path
        d={`M ${S * 0.56} ${topo + S * 0.2} l ${S * 0.1} 0 l 0 ${S * 0.03} l -${S * 0.12} 0 z`}
        fill={PRETO}
        stroke="none"
      />
    </G>
  );
}

// Tabela de classes: cor(es) de fundo, cor do número e pictograma.
const CLASSES: Record<string, FundoInfo> = {
  '1': {
    cor: LARANJA,
    corNumero: PRETO,
    pictograma: (S) => Explosao(S, PRETO),
  },
  '2.1': {
    cor: VERMELHO,
    corNumero: BRANCO,
    pictograma: (S) => Chama(S, BRANCO),
  },
  '2.2': {
    cor: VERDE,
    corNumero: BRANCO,
    pictograma: (S) => Cilindro(S, BRANCO),
  },
  '2.3': {
    cor: BRANCO,
    corNumero: PRETO,
    pictograma: (S) => Caveira(S, PRETO, false),
  },
  '3': {
    cor: VERMELHO,
    corNumero: BRANCO,
    pictograma: (S) => Chama(S, BRANCO),
  },
  '4.1': {
    // branco com listras verticais vermelhas (aproximado com fundo branco e
    // chama preta; as listras são indicadas por barras vermelhas).
    cor: BRANCO,
    corNumero: PRETO,
    pictograma: (S) => (
      <G>
        <ListrasVerticais S={S} cor={VERMELHO} />
        {Chama(S, PRETO)}
      </G>
    ),
  },
  '4.2': {
    corTopo: BRANCO,
    corBase: VERMELHO,
    corNumero: PRETO,
    pictograma: (S) => Chama(S, PRETO),
  },
  '4.3': {
    cor: AZUL,
    corNumero: BRANCO,
    pictograma: (S) => Chama(S, BRANCO),
  },
  '5.1': {
    cor: AMARELO,
    corNumero: PRETO,
    pictograma: (S) => ChamaCirculo(S, PRETO),
  },
  '5.2': {
    corTopo: VERMELHO,
    corBase: AMARELO,
    corNumero: PRETO,
    pictograma: (S) => Chama(S, BRANCO),
  },
  '6.1': {
    cor: BRANCO,
    corNumero: PRETO,
    pictograma: (S) => Caveira(S, PRETO, true),
  },
  '6.2': {
    cor: BRANCO,
    corNumero: PRETO,
    pictograma: (S) => Biohazard(S, PRETO),
  },
  '7': {
    corTopo: AMARELO,
    corBase: BRANCO,
    corNumero: PRETO,
    pictograma: (S) => Radioativo(S, PRETO),
  },
  '8': {
    corTopo: BRANCO,
    corBase: PRETO,
    corNumero: BRANCO,
    pictograma: (S) => Corrosivo(S),
  },
  '9': {
    padrao: 'listras',
    corNumero: PRETO,
    numeroSublinhado: true,
    pictograma: () => <></>,
  },
  default: {
    cor: BRANCO,
    corNumero: PRETO,
    pictograma: () => <></>,
  },
};

// Listras verticais vermelhas (classe 4.1 — fundo branco com listras).
// Desenhadas cobrindo todo o losango; o recorte "losangoFill" (aplicado no
// grupo do pictograma, em RotuloRisco) garante que não vazem da borda.
function ListrasVerticais({ S, cor }: { S: number; cor: string }): ReactElement {
  const listras: ReactElement[] = [];
  const n = 7;
  const passo = S / (n * 2); // listra + espaço de mesma largura
  for (let i = 0; i < n; i++) {
    listras.push(
      <Rect
        key={i}
        x={passo + i * passo * 2}
        y={0}
        width={passo}
        height={S}
        fill={cor}
      />,
    );
  }
  return <G>{listras}</G>;
}
