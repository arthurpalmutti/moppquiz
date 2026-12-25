// Lógica pura do simulado: seleção de questões por modo e cálculo de resultado.
// Também expõe helpers para carregar os datasets JSON empacotados no app.

import questoesData from '../assets/data/questoes.json';
import placasData from '../assets/data/placas.json';

import type {
  ModoSimulado,
  Materia,
  Placa,
  Questao,
  RespostaUsuario,
} from '@/types';

// Quantidade alvo de questões por modo.
const QTD_RAPIDO = 10;
const QTD_COMPLETO = 30;

// Retorna uma nova lista embaralhada (Fisher-Yates), sem mutar a original.
function embaralhar<T>(itens: T[]): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Seleciona as questões de um simulado conforme o modo:
 * - 'rapido'  => até 10 questões quaisquer
 * - 'completo' => até 30 questões quaisquer
 * - 'materia' => todas as questões da matéria informada em opts.materia
 *
 * As questões são embaralhadas e então cortadas no alvo. Quando existem menos
 * questões do que o alvo (ex.: 'completo' pede 30 mas só há 15 cadastradas),
 * o resultado é LIMITADO à quantidade disponível, SEM duplicar questões.
 * O caller recebe no máximo `todas.length` itens.
 */
export function selecionarQuestoes(
  todas: Questao[],
  modo: ModoSimulado,
  opts?: { materia?: Materia; quantidade?: number }
): Questao[] {
  if (modo === 'materia') {
    const materia = opts?.materia;
    const filtradas = materia
      ? todas.filter((q) => q.materia === materia)
      : todas;
    return embaralhar(filtradas);
  }

  const alvoPadrao = modo === 'rapido' ? QTD_RAPIDO : QTD_COMPLETO;
  const alvo = opts?.quantidade ?? alvoPadrao;
  const embaralhadas = embaralhar(todas);
  // Cap em `embaralhadas.length`: slice além do tamanho apenas retorna todos
  // os itens, garantindo que nunca haja duplicação.
  return embaralhadas.slice(0, Math.min(alvo, embaralhadas.length));
}

// Calcula acertos e total a partir das respostas do usuário.
export function calcularResultado(respostas: RespostaUsuario[]): {
  acertos: number;
  total: number;
} {
  const total = respostas.length;
  const acertos = respostas.filter((r) => r.correta).length;
  return { acertos, total };
}

// Carrega as questões empacotadas, tipadas como Questao[].
export function loadQuestoes(): Questao[] {
  return questoesData as unknown as Questao[];
}

// Carrega as placas empacotadas, tipadas como Placa[].
export function loadPlacas(): Placa[] {
  return placasData as unknown as Placa[];
}
