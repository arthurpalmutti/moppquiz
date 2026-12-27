// Cálculo de "prontidão para a prova" (readiness).
// Função pura e determinística: recebe tudo o que precisa por parâmetro e não
// toca em AsyncStorage nem em imports com efeito colateral. Isso a torna fácil
// de testar e previsível.

import type { Historico } from '@/types';

// Pesos de cada dimensão da prontidão (somam 1).
const PESO_QUESTOES = 0.6;
const PESO_PLACAS = 0.25;
const PESO_GUIAS = 0.15;

// Dentro do peso de questões, quanto vem do acerto recente e quanto vem da
// cobertura (quantas questões distintas do banco já foram acertadas). Incluir a
// cobertura garante que acertar sempre as mesmas poucas questões gratuitas não
// leve a prontidão a 100%.
const PESO_ACERTO_RECENTE = 0.5;
const PESO_COBERTURA = 0.5;

// Quantos simulados recentes entram no cálculo do acerto recente.
const SIMULADOS_RECENTES = 5;

// Total de módulos do Guia Rápido (fixo pela especificação).
const TOTAL_GUIAS = 5;

export type FaixaProntidao = 'baixa' | 'media' | 'alta';

export interface ProntidaoInput {
  // Histórico de simulados realizados (para o acerto recente).
  historico: Historico;
  // Ids distintos de questões já respondidas corretamente em algum momento.
  questoesCorretasUnicas: string[];
  // Total de questões no banco (ex.: 60).
  totalQuestoes: number;
  // Quantidade de placas marcadas como memorizadas.
  placasMemorizadas: number;
  // Total de placas disponíveis (ex.: 27).
  totalPlacas: number;
  // Quantidade de módulos do Guia Rápido lidos.
  guiasLidos: number;
}

export interface ProntidaoResultado {
  // Percentual geral de prontidão, de 0 a 100 (inteiro).
  percentual: number;
  // Faixa textual: <40 baixa, 40-66 media, >=67 alta.
  faixa: FaixaProntidao;
  // Mensagem motivacional apontando o ponto mais fraco.
  proximoPasso: string;
}

// Limita um valor ao intervalo [0, 1].
function clamp01(valor: number): number {
  if (!Number.isFinite(valor) || valor <= 0) {
    return 0;
  }
  return valor > 1 ? 1 : valor;
}

// Razão segura: 0 quando o total é 0 e resultado sempre em [0, 1].
function razao(parte: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return clamp01(parte / total);
}

// Acerto médio dos simulados mais recentes, em [0, 1].
function acertoRecente(historico: Historico): number {
  if (historico.length === 0) {
    return 0;
  }
  const recentes = historico.slice(-SIMULADOS_RECENTES);
  let acertos = 0;
  let total = 0;
  for (const r of recentes) {
    acertos += r.acertos;
    total += r.total;
  }
  return razao(acertos, total);
}

/**
 * Calcula a prontidão para a prova a partir de métricas já agregadas.
 *
 * Fórmula (seção 6.1 da especificação):
 * - 60% desempenho em questões = média de (acerto recente) e (cobertura de
 *   questões distintas acertadas / total de questões do banco). Como a
 *   cobertura usa o banco inteiro no denominador, responder só as questões
 *   gratuitas nunca leva essa dimensão (nem o total) a 100%.
 * - 25% placas memorizadas / total de placas.
 * - 15% guias lidos / total de guias (5).
 *
 * Retorna percentual 0..100, a faixa e uma mensagem de próximo passo que aponta
 * a dimensão mais fraca.
 */
export function calcularProntidao(
  input: ProntidaoInput,
): ProntidaoResultado {
  const acerto = acertoRecente(input.historico);
  const cobertura = razao(input.questoesCorretasUnicas.length, input.totalQuestoes);
  const desempenhoQuestoes =
    acerto * PESO_ACERTO_RECENTE + cobertura * PESO_COBERTURA;

  const scorePlacas = razao(input.placasMemorizadas, input.totalPlacas);
  const scoreGuias = razao(input.guiasLidos, TOTAL_GUIAS);

  const fracao =
    desempenhoQuestoes * PESO_QUESTOES +
    scorePlacas * PESO_PLACAS +
    scoreGuias * PESO_GUIAS;

  const percentual = Math.round(clamp01(fracao) * 100);

  let faixa: FaixaProntidao;
  if (percentual < 40) {
    faixa = 'baixa';
  } else if (percentual < 67) {
    faixa = 'media';
  } else {
    faixa = 'alta';
  }

  return {
    percentual,
    faixa,
    proximoPasso: montarProximoPasso(desempenhoQuestoes, scorePlacas, scoreGuias),
  };
}

// Escolhe a dimensão mais fraca e devolve uma frase motivacional em pt-BR.
function montarProximoPasso(
  desempenhoQuestoes: number,
  scorePlacas: number,
  scoreGuias: number,
): string {
  const dimensoes: { chave: 'questoes' | 'placas' | 'guias'; valor: number }[] = [
    { chave: 'questoes', valor: desempenhoQuestoes },
    { chave: 'placas', valor: scorePlacas },
    { chave: 'guias', valor: scoreGuias },
  ];

  let maisFraca = dimensoes[0];
  for (const d of dimensoes) {
    if (d.valor < maisFraca.valor) {
      maisFraca = d;
    }
  }

  switch (maisFraca.chave) {
    case 'placas':
      return 'Revise as placas de risco no modo Placas para memorizar mais símbolos.';
    case 'guias':
      return 'Leia os módulos do Guia Rápido para reforçar o conteúdo da prova.';
    case 'questoes':
    default:
      return 'Faça mais simulados: a meta é 20 de 30 acertos (67%); mire 70%+ para ir tranquilo.';
  }
}
