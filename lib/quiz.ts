// Lógica pura do simulado: seleção de questões por modo e cálculo de resultado.
// Também expõe helpers para carregar os datasets JSON empacotados no app.

import guiaData from '../assets/data/guia.json';
import placasData from '../assets/data/placas.json';

import { QUESTOES } from '@/lib/questoes';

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

/**
 * Critério oficial de aprovação (Res. CONTRAN 1.020/2025 + Portaria SENATRAN
 * 923/2025): a prova teórica do DETRAN tem 30 questões e aprova com no mínimo
 * 20 acertos (~67%). Para simulados menores (Rápido, amostra de matéria) não há
 * critério legal; usamos o mesmo piso proporcional de 67%.
 *
 * - total === 30 (prova completa) => aprovado quando acertos >= 20.
 * - demais totais => aprovado quando acertos/total >= 0,67.
 */
export function aprovadoNoSimulado(acertos: number, total: number): boolean {
  if (total <= 0) {
    return false;
  }
  if (total === QTD_COMPLETO) {
    return acertos >= 20;
  }
  return acertos / total >= 0.67;
}

/**
 * Id da 3ª questão da amostra grátis por matéria (a questão mais realista e
 * rica em conteúdo, com explicação comentada). Na amostra de matéria para o
 * usuário gratuito, essa questão é forçada para a ÚLTIMA posição, mantendo as
 * três questões livres em ordem estável (sem embaralhamento). Matérias fora
 * deste mapa (direcao_defensiva, totalmente grátis) não usam amostra.
 */
const TERCEIRA_AMOSTRA_POR_MATERIA: Partial<Record<Materia, string>> = {
  legislacao: 'leg-003',
  // produtos_perigosos: a amostra inclui a questão visual isFree (painel
  // X88/1831, óleum, vis-028) para cumprir o requisito de >=1 visual, mas a
  // 3ª posição (forçada ao fim) é a questão de conteúdo rico pro-004
  // (número ONU / ANTT 5.998/2022), a explicação mais completa do conjunto.
  produtos_perigosos: 'pro-004',
  // prevencao_incendio: a 3ª questão de conteúdo rico é pri-003 (vítima
  // inconsciente / autoproteção), a explicação mais completa da amostra.
  prevencao_incendio: 'pri-003',
};

/**
 * Conjunto EXPLÍCITO das 3 questões da amostra grátis por matéria Pro, em
 * ordem estável. Fixar os ids aqui desacopla a amostra da contagem de
 * questões `isFree` da matéria: algumas questões visuais são marcadas isFree
 * só para alimentar o pool gratuito do Simulado Rápido (ex.: vis-016, vis-020
 * em prevencao_incendio; vis-038 em produtos_perigosos) e NÃO devem inflar a
 * degustação de matéria, que precisa ser sempre exatamente 3. O id listado em
 * TERCEIRA_AMOSTRA_POR_MATERIA é forçado para a última posição; os demais
 * mantêm ordem crescente de id. direcao_defensiva (grátis) fica de fora.
 */
const AMOSTRA_IDS_POR_MATERIA: Partial<Record<Materia, readonly string[]>> = {
  legislacao: ['leg-001', 'leg-002', 'leg-003'],
  // Inclui a questão visual isFree vis-028 (requisito de >=1 visual) + a
  // questão de conteúdo rico pro-004 (forçada ao fim) + pro-001.
  produtos_perigosos: ['pro-001', 'vis-028', 'pro-004'],
  // v4: amostra definitiva — inc-023 é a questão prática de classe de
  // fogo/extintor (iniciante, marcada isFree neste feature), pri-001 e a
  // questão de conteúdo rico pri-003 (forçada ao fim).
  prevencao_incendio: ['inc-023', 'pri-001', 'pri-003'],
};

// Matérias que, para o usuário gratuito, abrem apenas uma amostra parcial em
// vez do acervo inteiro da matéria. Isso cobre:
//  - as 3 matérias Pro (amostra fixa de 3 ids via AMOSTRA_IDS_POR_MATERIA); e
//  - direcao_defensiva, que a partir do v6 é 12 grátis + 48 Pro: o usuário
//    gratuito recebe apenas as 12 questões isFree (amostra dinâmica, NÃO um
//    conjunto fixo de 3 ids). direcao_defensiva de propósito fica FORA de
//    AMOSTRA_IDS_POR_MATERIA / TERCEIRA_AMOSTRA_POR_MATERIA (o validador exige
//    isso): o fluxo gratuito dela é tratado por ramificação em
//    `selecionarQuestoes`, não pelo mapa de 3 ids.
export function materiaTemAmostra(materia: Materia | undefined): boolean {
  return (
    materia !== undefined &&
    (materia in TERCEIRA_AMOSTRA_POR_MATERIA ||
      materia === 'direcao_defensiva')
  );
}

/**
 * Tamanho da amostra grátis de matéria para o usuário gratuito, por matéria:
 *  - 3 para as 3 matérias Pro (amostra fixa de 3 ids);
 *  - a contagem de questões `isFree` para direcao_defensiva (12 no v6),
 *    derivada dinamicamente do acervo para acompanhar o banco sem edição.
 * Retorna 0 para matérias sem amostra parcial. A UI do resultado usa esse
 * número para montar a cópia "Você testou X de N perguntas deste módulo...".
 */
export function tamanhoAmostraMateria(
  materia: Materia | undefined,
  todas: Questao[],
): number {
  if (materia === undefined) {
    return 0;
  }
  if (materia === 'direcao_defensiva') {
    return todas.filter((q) => q.materia === materia && q.isFree).length;
  }
  return (AMOSTRA_IDS_POR_MATERIA[materia] ?? []).length;
}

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
    /**
     * Amostra grátis de matéria: quando true (modo 'materia'), devolve apenas
     * as questões gratuitas da matéria em ORDEM ESTÁVEL (sem embaralhar), com a
     * 3ª questão de conteúdo rico forçada para o fim. Usado para o usuário
     * gratuito nas 4 matérias Pro. Ignorado fora do modo 'materia'.
     */
    amostraMateria?: boolean;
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

    // Amostra grátis de matéria: ordem estável das questões livres, com a 3ª
    // questão de conteúdo rico no fim. Não embaralha, para que a degustação
    // seja previsível e termine sempre na questão comentada.
    if (opts?.amostraMateria && materia) {
      // direcao_defensiva (v6: 12 grátis + 48 Pro) não usa o mapa fixo de 3
      // ids: a amostra gratuita é TODAS as suas questões isFree, em ordem
      // estável por id (dir-001..dir-012). Nenhuma questão Pro (dir-e01..e48)
      // entra, pois filtramos por isFree. Mantém-se fora de
      // AMOSTRA_IDS_POR_MATERIA para não quebrar o validador.
      if (materia === 'direcao_defensiva') {
        return todas
          .filter((q) => q.materia === materia && q.isFree)
          .sort((a, b) => a.id.localeCompare(b.id));
      }

      // Amostra de exatamente 3 ids fixos por matéria (ver
      // AMOSTRA_IDS_POR_MATERIA). Resolve cada id na questão do acervo e
      // descarta ids ausentes, mantendo a amostra blindada contra o número de
      // questões isFree da matéria. A 3ª questão rica em conteúdo vai ao fim.
      const terceiraId = TERCEIRA_AMOSTRA_POR_MATERIA[materia];
      const amostraIds = AMOSTRA_IDS_POR_MATERIA[materia] ?? [];
      const porId = new Map(todas.map((q) => [q.id, q]));
      const gratis = amostraIds
        .map((id) => porId.get(id))
        .filter((q): q is Questao => q !== undefined);
      return [...gratis].sort((a, b) => {
        if (a.id === terceiraId) return 1;
        if (b.id === terceiraId) return -1;
        return a.id.localeCompare(b.id);
      });
    }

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
  return QUESTOES;
}

// Carrega as placas empacotadas, tipadas como Placa[].
export function loadPlacas(): Placa[] {
  return placasData as unknown as Placa[];
}

// Carrega os módulos do Guia Rápido empacotados, tipados como GuiaModulo[].
export function loadGuia(): GuiaModulo[] {
  return guiaData as unknown as GuiaModulo[];
}
