// Lógica pura do simulado: seleção de questões por modo e cálculo de resultado.
// Também expõe helpers para carregar os datasets JSON empacotados no app.

import guiaData from '../assets/data/guia.json';
import questoesData from '../assets/data/questoes.json';
import placasData from '../assets/data/placas.json';

import type {
  ModoSimulado,
  GuiaModulo,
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
 * - 'revisao_erros' => apenas as questões cujos ids estão em opts.errosIds
 *
 * As questões são embaralhadas e então cortadas no alvo. Quando existem menos
 * questões do que o alvo (ex.: 'completo' pede 30 mas só há 15 cadastradas),
 * o resultado é LIMITADO à quantidade disponível, SEM duplicar questões.
 * O caller recebe no máximo `todas.length` itens.
 *
 * Gating freemium: quando `opts.somenteGratis` é verdadeiro (usuário sem Pro),
 * a seleção é restrita às questões gratuitas (`isFree === true`) ANTES do
 * embaralhamento/corte. Assim um usuário gratuito nunca recebe uma questão Pro
 * no meio da sessão. Usuários Pro passam `somenteGratis: false` e enxergam o
 * acervo completo.
 */
export function selecionarQuestoes(
  todas: Questao[],
  modo: ModoSimulado,
  opts?: {
    materia?: Materia;
    quantidade?: number;
    somenteGratis?: boolean;
    errosIds?: string[];
  }
): Questao[] {
  // Restringe ao acervo gratuito quando o usuário não tem acesso Pro.
  const acervo = opts?.somenteGratis
    ? todas.filter((q) => q.isFree)
    : todas;

  if (modo === 'revisao_erros') {
    // Revisão de erros: devolve as questões cujos ids foram errados antes.
    // Preserva a ordem da lista de ids e ignora ids sem questão correspondente.
    const porId = new Map(acervo.map((q) => [q.id, q]));
    const ids = opts?.errosIds ?? [];
    return ids
      .map((id) => porId.get(id))
      .filter((q): q is Questao => q !== undefined);
  }

  if (modo === 'materia') {
    const materia = opts?.materia;
    const filtradas = materia
      ? acervo.filter((q) => q.materia === materia)
      : acervo;
    return embaralhar(filtradas);
  }

  const alvoPadrao = modo === 'rapido' ? QTD_RAPIDO : QTD_COMPLETO;
  const alvo = opts?.quantidade ?? alvoPadrao;
  const embaralhadas = embaralhar(acervo);
  // Cap em `embaralhadas.length`: slice além do tamanho apenas retorna todos
  // os itens, garantindo que nunca haja duplicação.
  return embaralhadas.slice(0, Math.min(alvo, embaralhadas.length));
}

/**
 * Quantidade real de questões que o Simulado Rápido vai apresentar, dado o
 * acesso do usuário. Reaproveita a mesma regra de `selecionarQuestoes`
 * (restringe ao acervo gratuito quando `!isPro` e limita ao alvo do modo
 * rápido), para que o rótulo exibido na UI nunca prometa mais questões do que
 * a sessão realmente terá. Evita números fixos frágeis.
 */
export function contarQuestoesRapido(todas: Questao[], isPro: boolean): number {
  const acervo = isPro ? todas : todas.filter((q) => q.isFree);
  return Math.min(QTD_RAPIDO, acervo.length);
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

// Carrega os módulos do Guia Rápido empacotados, tipados como GuiaModulo[].
export function loadGuia(): GuiaModulo[] {
  return guiaData as unknown as GuiaModulo[];
}
