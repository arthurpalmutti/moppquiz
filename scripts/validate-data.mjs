#!/usr/bin/env node
/**
 * Validação de integridade do banco de questões (FEAT-005).
 *
 * ES module em Node puro — sem dependências, sem TypeScript. Carrega os 5
 * arquivos de `assets/data/questoes/` com `node:fs` + `JSON.parse` (robusto
 * entre versões do Node, sem import-assert) e aplica as regras de integridade
 * do banco. Coleta TODAS as falhas, imprime cada problema e sai com código 1
 * se houver qualquer falha; em caso de sucesso imprime um resumo legível e sai
 * com código 0.
 *
 * Uso: `npm run validate:data` (ou `node scripts/validate-data.mjs`).
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const QUESTOES_DIR = join(ROOT, 'assets', 'data', 'questoes');
const ROTULO_IMAGENS_TS = join(ROOT, 'components', 'placas', 'rotuloImagens.ts');
const QUIZ_TS = join(ROOT, 'lib', 'quiz.ts');
const GUIA_JSON = join(ROOT, 'assets', 'data', 'guia.json');

// Matérias Pro que expõem uma amostra grátis fixa de 3 questões em lib/quiz.ts
// (AMOSTRA_IDS_POR_MATERIA). direcao_defensiva é 100% grátis e NÃO aparece.
const MATERIAS_COM_AMOSTRA = [
  'legislacao',
  'produtos_perigosos',
  'prevencao_incendio',
];

// Os 5 módulos oficiais do Guia Rápido, na ordem esperada em guia.json.
const GUIA_SLUGS = [
  'como-ler-placas',
  'legislacao-documentos',
  'direcao-defensiva',
  'produtos-perigosos',
  'prevencao-incendio',
];
const GUIA_SLUGS_SET = new Set(GUIA_SLUGS);
const GUIA_CARDS_ESPERADOS = 31;

// Texto normativo revogado que não pode mais aparecer no conteúdo (Res.
// CONTRAN 789/2020 foi revogada pela Res. 1.020/2025 em 2025-12-09).
const TEXTO_REVOGADO = ['789/2020', 'CONTRAN 789'];

// Total de questões esperado no banco após a migração v6 (150 -> 250).
const TOTAL_QUESTOES_ESPERADO = 250;

// Contagem esperada por matéria, computada a partir do conjunto unificado
// QUESTOES (soma dos 5 arquivos, inclusive visuais.json — as questões visuais
// carregam materia produtos_perigosos/prevencao_incendio e entram nesses
// totais). Alvos do balanceamento v6.
const POR_MATERIA_ESPERADO = {
  legislacao: 65,
  direcao_defensiva: 60,
  produtos_perigosos: 65,
  prevencao_incendio: 60,
};

// Total esperado de questões gratuitas (isFree:true). Teto travado em v6.
const IS_FREE_ESPERADO = 28;

// Total esperado de questões visuais (com campo `visual`), igual ao tamanho de
// visuais.json.
const VISUAIS_ESPERADO = 40;

// Os 5 arquivos por matéria que compõem o banco (4 módulos oficiais da
// Portaria SENATRAN 923/2025 + o arquivo de questões visuais).
const ARQUIVOS = [
  'legislacao.json',
  'direcao_defensiva.json',
  'produtos_perigosos.json',
  'prevencao_incendio.json',
  'visuais.json',
];

// Conjunto canônico dos 4 módulos oficiais.
const MATERIAS = [
  'legislacao',
  'direcao_defensiva',
  'produtos_perigosos',
  'prevencao_incendio',
];
const MATERIAS_SET = new Set(MATERIAS);

// As 15 classes oficiais de rótulo de risco (ABNT NBR 7500) esperadas.
const CLASSES_ESPERADAS = [
  '1',
  '2.1',
  '2.2',
  '2.3',
  '3',
  '4.1',
  '4.2',
  '4.3',
  '5.1',
  '5.2',
  '6.1',
  '6.2',
  '7',
  '8',
  '9',
];

const problemas = [];
const falha = (msg) => problemas.push(msg);

/** Normaliza um enunciado para detecção de duplicatas. */
function normalizar(texto) {
  return String(texto).trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Lê as chaves de `PLACA_IMAGENS` em components/placas/rotuloImagens.ts como
 * texto (fonte da verdade) e confere que elas correspondem exatamente às 15
 * classes esperadas. Qualquer divergência (drift do mapa do componente) é
 * falha. Retorna o Set de classes extraídas para validar as questões.
 */
function carregarClassesOficiais() {
  let fonte;
  try {
    fonte = readFileSync(ROTULO_IMAGENS_TS, 'utf8');
  } catch (err) {
    falha(
      `Não foi possível ler ${ROTULO_IMAGENS_TS}: ${err.message}. ` +
        'A validação de rótulos depende desse mapa como fonte da verdade.'
    );
    return null;
  }

  // Isola o corpo do objeto literal de PLACA_IMAGENS para não capturar chaves
  // de outros objetos no arquivo.
  const inicio = fonte.indexOf('PLACA_IMAGENS');
  const abre = inicio === -1 ? -1 : fonte.indexOf('{', inicio);
  const fecha = abre === -1 ? -1 : fonte.indexOf('};', abre);
  if (inicio === -1 || abre === -1 || fecha === -1) {
    falha(
      'Não foi possível localizar o objeto PLACA_IMAGENS em ' +
        'components/placas/rotuloImagens.ts.'
    );
    return null;
  }
  const corpo = fonte.slice(abre, fecha);

  // Captura as chaves entre aspas antes de ':' (ex.: '2.1': require(...)).
  const chaves = [];
  const re = /['"]([^'"]+)['"]\s*:/g;
  let m;
  while ((m = re.exec(corpo)) !== null) {
    chaves.push(m[1]);
  }

  const extraidas = new Set(chaves);
  const esperadas = new Set(CLASSES_ESPERADAS);

  const faltando = [...esperadas].filter((c) => !extraidas.has(c));
  const extras = [...extraidas].filter((c) => !esperadas.has(c));
  if (faltando.length > 0 || extras.length > 0) {
    falha(
      'O mapa PLACA_IMAGENS divergiu das 15 classes oficiais esperadas. ' +
        (faltando.length ? `Faltando: ${faltando.join(', ')}. ` : '') +
        (extras.length ? `Inesperadas: ${extras.join(', ')}. ` : '')
    );
  }

  return extraidas;
}

/** Carrega e faz parse de um arquivo JSON; falha dura em erro de parse. */
function carregarArquivo(nome) {
  const caminho = join(QUESTOES_DIR, nome);
  let bruto;
  try {
    bruto = readFileSync(caminho, 'utf8');
  } catch (err) {
    falha(`Não foi possível ler ${nome}: ${err.message}`);
    return null;
  }
  try {
    return JSON.parse(bruto);
  } catch (err) {
    falha(`Erro de parse JSON em ${nome}: ${err.message}`);
    return null;
  }
}

/**
 * Lê o mapa AMOSTRA_IDS_POR_MATERIA de lib/quiz.ts como TEXTO (fonte da
 * verdade), mesma técnica usada em carregarClassesOficiais para PLACA_IMAGENS.
 * Retorna um objeto { materia: [ids...] } com apenas as entradas encontradas.
 * Falha (e retorna null) se o bloco não puder ser localizado.
 */
function carregarAmostraPorMateria() {
  let fonte;
  try {
    fonte = readFileSync(QUIZ_TS, 'utf8');
  } catch (err) {
    falha(
      `Não foi possível ler ${QUIZ_TS}: ${err.message}. ` +
        'A validação da amostra grátis depende desse mapa como fonte da verdade.'
    );
    return null;
  }

  // Isola o corpo do objeto literal de AMOSTRA_IDS_POR_MATERIA.
  const inicio = fonte.indexOf('AMOSTRA_IDS_POR_MATERIA');
  const abre = inicio === -1 ? -1 : fonte.indexOf('{', inicio);
  const fecha = abre === -1 ? -1 : fonte.indexOf('};', abre);
  if (inicio === -1 || abre === -1 || fecha === -1) {
    falha(
      'Não foi possível localizar o objeto AMOSTRA_IDS_POR_MATERIA em lib/quiz.ts.'
    );
    return null;
  }
  const corpo = fonte.slice(abre + 1, fecha);

  // Captura cada linha `materia: ['id', 'id', ...]`, ignorando comentários.
  const mapa = {};
  const re = /(\w+)\s*:\s*\[([^\]]*)\]/g;
  let m;
  while ((m = re.exec(corpo)) !== null) {
    const materia = m[1];
    const ids = [];
    const reId = /['"]([^'"]+)['"]/g;
    let idm;
    while ((idm = reId.exec(m[2])) !== null) {
      ids.push(idm[1]);
    }
    mapa[materia] = ids;
  }
  return mapa;
}

/** Carrega e faz parse de guia.json; falha dura em erro de leitura/parse. */
function carregarGuia() {
  let bruto;
  try {
    bruto = readFileSync(GUIA_JSON, 'utf8');
  } catch (err) {
    falha(`Não foi possível ler assets/data/guia.json: ${err.message}`);
    return null;
  }
  try {
    return JSON.parse(bruto);
  } catch (err) {
    falha(`Erro de parse JSON em assets/data/guia.json: ${err.message}`);
    return null;
  }
}

/**
 * Regra: nenhum texto de questão (enunciado/alternativa/explicacao) nem do
 * guia.json pode citar a norma revogada (789/2020 ou "CONTRAN 789"). Varre o
 * banco já carregado e o texto bruto do guia.json.
 */
function verificarTextoRevogado(todas) {
  const contem = (texto) => {
    const t = String(texto);
    return TEXTO_REVOGADO.find((termo) => t.includes(termo));
  };

  for (const { questao: q, arquivo, indice } of todas) {
    if (q === null || typeof q !== 'object') continue;
    const ref = q && q.id ? `${arquivo}[id=${q.id}]` : `${arquivo}[#${indice}]`;
    const campos = [];
    if (typeof q.enunciado === 'string') campos.push(['enunciado', q.enunciado]);
    if (typeof q.explicacao === 'string') campos.push(['explicacao', q.explicacao]);
    if (Array.isArray(q.alternativas)) {
      q.alternativas.forEach((alt, i) => campos.push([`alternativa[${i}]`, alt]));
    }
    for (const [nome, valor] of campos) {
      const achado = contem(valor);
      if (achado) {
        falha(
          `${ref}: ${nome} cita a norma revogada "${achado}". ` +
            'Substitua por Res. CONTRAN 1.020/2025 + Portaria SENATRAN 923/2025.'
        );
      }
    }
  }

  // Varre o texto bruto do guia.json (cobre títulos, bullets, macetes, etc.).
  let brutoGuia;
  try {
    brutoGuia = readFileSync(GUIA_JSON, 'utf8');
  } catch {
    return; // Falha de leitura já é reportada por carregarGuia.
  }
  for (const termo of TEXTO_REVOGADO) {
    if (brutoGuia.includes(termo)) {
      falha(
        `assets/data/guia.json cita a norma revogada "${termo}". ` +
          'Substitua por Res. CONTRAN 1.020/2025 + Portaria SENATRAN 923/2025.'
      );
    }
  }
}

/**
 * Valida a integridade da amostra grátis fixa de cada matéria Pro: exatamente
 * 3 ids; todos existem no banco; todos são isFree:true; e produtos_perigosos
 * tem >=1 questão com `visual`. direcao_defensiva NÃO pode aparecer no mapa.
 */
function verificarAmostra(bancoPorId) {
  const mapa = carregarAmostraPorMateria();
  if (mapa === null) return;

  if (Object.prototype.hasOwnProperty.call(mapa, 'direcao_defensiva')) {
    falha(
      'AMOSTRA_IDS_POR_MATERIA não deve conter direcao_defensiva ' +
        '(matéria 100% grátis, sem amostra).'
    );
  }

  for (const materia of MATERIAS_COM_AMOSTRA) {
    const ids = mapa[materia];
    if (!Array.isArray(ids)) {
      falha(`AMOSTRA_IDS_POR_MATERIA: matéria "${materia}" ausente do mapa.`);
      continue;
    }
    if (ids.length !== 3) {
      falha(
        `AMOSTRA_IDS_POR_MATERIA[${materia}]: deve ter exatamente 3 ids (tem ${ids.length}).`
      );
    }
    let temVisual = false;
    for (const id of ids) {
      const q = bancoPorId.get(id);
      if (!q) {
        falha(
          `AMOSTRA_IDS_POR_MATERIA[${materia}]: id "${id}" não existe no banco.`
        );
        continue;
      }
      if (q.isFree !== true) {
        falha(
          `AMOSTRA_IDS_POR_MATERIA[${materia}]: id "${id}" não é isFree:true.`
        );
      }
      if (q.visual) temVisual = true;
    }
    if (materia === 'produtos_perigosos' && !temVisual) {
      falha(
        'AMOSTRA_IDS_POR_MATERIA[produtos_perigosos]: ' +
          'pelo menos 1 das 3 questões deve ter `visual`.'
      );
    }
  }
}

/**
 * Valida guia.json: exatamente 5 módulos; slugs = os 5 oficiais; 31 cards no
 * total; cada módulo com titulo, descricao, isFree boolean e cards array; cada
 * card com titulo não vazio e bullets array não vazio. Retorna o total de
 * cards para o resumo (ou null em falha estrutural).
 */
function verificarGuia() {
  const guia = carregarGuia();
  if (guia === null) return null;
  if (!Array.isArray(guia)) {
    falha('assets/data/guia.json não é um array JSON.');
    return null;
  }

  if (guia.length !== 5) {
    falha(`guia.json: deve ter exatamente 5 módulos (tem ${guia.length}).`);
  }

  const slugsVistos = new Set();
  let totalCards = 0;

  guia.forEach((mod, i) => {
    const ref = mod && mod.slug ? `guia[slug=${mod.slug}]` : `guia[#${i}]`;
    if (mod === null || typeof mod !== 'object' || Array.isArray(mod)) {
      falha(`${ref}: módulo não é um objeto.`);
      return;
    }

    if (typeof mod.slug !== 'string' || !GUIA_SLUGS_SET.has(mod.slug)) {
      falha(`${ref}: slug "${mod.slug}" não é um dos 5 módulos oficiais.`);
    } else {
      slugsVistos.add(mod.slug);
    }

    if (typeof mod.titulo !== 'string' || mod.titulo.trim() === '') {
      falha(`${ref}: titulo ausente ou vazio.`);
    }
    if (typeof mod.descricao !== 'string' || mod.descricao.trim() === '') {
      falha(`${ref}: descricao ausente ou vazia.`);
    }
    if (typeof mod.isFree !== 'boolean') {
      falha(`${ref}: isFree deve ser boolean (tem ${typeof mod.isFree}).`);
    }

    if (!Array.isArray(mod.cards)) {
      falha(`${ref}: cards deve ser um array.`);
      return;
    }
    totalCards += mod.cards.length;

    mod.cards.forEach((card, j) => {
      const cref = `${ref}.cards[#${j}]`;
      if (card === null || typeof card !== 'object' || Array.isArray(card)) {
        falha(`${cref}: card não é um objeto.`);
        return;
      }
      if (typeof card.titulo !== 'string' || card.titulo.trim() === '') {
        falha(`${cref}: titulo ausente ou vazio.`);
      }
      if (!Array.isArray(card.bullets) || card.bullets.length === 0) {
        falha(`${cref}: bullets deve ser um array não vazio.`);
      }
    });
  });

  const faltando = GUIA_SLUGS.filter((s) => !slugsVistos.has(s));
  if (faltando.length > 0) {
    falha(`guia.json: módulos oficiais ausentes: ${faltando.join(', ')}.`);
  }

  if (totalCards !== GUIA_CARDS_ESPERADOS) {
    falha(
      `guia.json: total de cards deve ser ${GUIA_CARDS_ESPERADOS} (tem ${totalCards}).`
    );
  }

  return totalCards;
}

function main() {
  const classesOficiais = carregarClassesOficiais();

  const idsVistos = new Map(); // id -> arquivo onde apareceu primeiro
  const enunciadosVistos = new Map(); // enunciado normalizado -> descrição de origem
  const todas = []; // { questao, arquivo }

  for (const nome of ARQUIVOS) {
    const dados = carregarArquivo(nome);
    if (dados === null) continue;
    if (!Array.isArray(dados)) {
      falha(`${nome} não é um array JSON.`);
      continue;
    }
    dados.forEach((q, i) => todas.push({ questao: q, arquivo: nome, indice: i }));
  }

  for (const { questao: q, arquivo, indice } of todas) {
    const ref = q && q.id ? `${arquivo}[id=${q.id}]` : `${arquivo}[#${indice}]`;

    if (q === null || typeof q !== 'object' || Array.isArray(q)) {
      falha(`${ref}: questão não é um objeto.`);
      continue;
    }

    // Regra 2: ids únicos.
    if (typeof q.id !== 'string' || q.id.trim() === '') {
      falha(`${ref}: id ausente ou vazio.`);
    } else if (idsVistos.has(q.id)) {
      falha(
        `id duplicado "${q.id}" em ${arquivo} (visto antes em ${idsVistos.get(q.id)}).`
      );
    } else {
      idsVistos.set(q.id, arquivo);
    }

    // Regra 3: enunciados únicos (normalizados).
    if (typeof q.enunciado !== 'string' || q.enunciado.trim() === '') {
      falha(`${ref}: enunciado ausente ou vazio.`);
    } else {
      const chave = normalizar(q.enunciado);
      if (enunciadosVistos.has(chave)) {
        falha(
          `${ref}: enunciado duplicado (igual a ${enunciadosVistos.get(chave)}).`
        );
      } else {
        enunciadosVistos.set(chave, ref);
      }
    }

    // Regra 4: alternativas (exatamente 4, não vazias).
    if (!Array.isArray(q.alternativas) || q.alternativas.length !== 4) {
      falha(
        `${ref}: deve ter exatamente 4 alternativas (tem ${
          Array.isArray(q.alternativas) ? q.alternativas.length : 'não-array'
        }).`
      );
    } else {
      q.alternativas.forEach((alt, idx) => {
        if (typeof alt !== 'string' || alt.trim() === '') {
          falha(`${ref}: alternativa ${idx} vazia ou não-string.`);
        }
      });
    }

    // Regra 4: corretaIndex inteiro em 0..3.
    if (
      typeof q.corretaIndex !== 'number' ||
      !Number.isInteger(q.corretaIndex) ||
      q.corretaIndex < 0 ||
      q.corretaIndex > 3
    ) {
      falha(`${ref}: corretaIndex deve ser inteiro em 0..3 (tem ${q.corretaIndex}).`);
    }

    // Regra 4: explicacao não vazia.
    if (typeof q.explicacao !== 'string' || q.explicacao.trim() === '') {
      falha(`${ref}: explicacao ausente ou vazia.`);
    }

    // Regra 4: materia no conjunto canônico.
    if (!MATERIAS_SET.has(q.materia)) {
      falha(`${ref}: materia inválida "${q.materia}".`);
    }

    // Regra 5: integridade do campo visual.
    if (q.visual !== undefined) {
      const v = q.visual;
      if (v === null || typeof v !== 'object') {
        falha(`${ref}: visual deve ser um objeto.`);
      } else if (v.tipo === 'rotulo') {
        if (typeof v.classe !== 'string' || v.classe.trim() === '') {
          falha(`${ref}: visual.classe ausente ou vazia.`);
        } else if (classesOficiais && !classesOficiais.has(v.classe)) {
          falha(
            `${ref}: visual.classe "${v.classe}" não é uma das classes oficiais do rótulo.`
          );
        }
      } else if (v.tipo === 'painel') {
        if (typeof v.numeroRisco !== 'string' || v.numeroRisco.trim() === '') {
          falha(`${ref}: visual.numeroRisco deve ser string não vazia.`);
        }
        if (typeof v.numeroOnu !== 'string' || v.numeroOnu.trim() === '') {
          falha(`${ref}: visual.numeroOnu deve ser string não vazia.`);
        }
      } else {
        falha(`${ref}: visual.tipo inválido "${v.tipo}" (esperado 'rotulo' ou 'painel').`);
      }
    }
  }

  // Mapa id -> questão para as checagens cruzadas (amostra grátis).
  const bancoPorId = new Map();
  for (const { questao: q } of todas) {
    if (q && typeof q === 'object' && typeof q.id === 'string') {
      if (!bancoPorId.has(q.id)) bancoPorId.set(q.id, q);
    }
  }

  // Checagens adicionais (coletam falhas, não interrompem).
  verificarAmostra(bancoPorId);
  verificarTextoRevogado(todas);
  const guiaCards = verificarGuia();

  // Contagens agregadas do banco unificado (todas usadas tanto nas asserções
  // de contagem quanto no resumo de sucesso).
  const total = todas.length;
  const porMateria = Object.fromEntries(MATERIAS.map((m) => [m, 0]));
  let visualTotal = 0;
  let rotuloTotal = 0;
  let painelTotal = 0;
  let isFreeTotal = 0;

  for (const { questao: q } of todas) {
    if (q && typeof q === 'object') {
      if (porMateria[q.materia] !== undefined) porMateria[q.materia] += 1;
      if (q.isFree === true) isFreeTotal += 1;
      if (q.visual) {
        visualTotal += 1;
        if (q.visual.tipo === 'rotulo') rotuloTotal += 1;
        else if (q.visual.tipo === 'painel') painelTotal += 1;
      }
    }
  }

  // Asserções de contagem — coletadas em `problemas` para que TODAS as
  // divergências apareçam de uma vez, não só a primeira.
  if (total !== TOTAL_QUESTOES_ESPERADO) {
    falha(`Total de questões deve ser ${TOTAL_QUESTOES_ESPERADO} (tem ${total}).`);
  }

  for (const m of MATERIAS) {
    const esperado = POR_MATERIA_ESPERADO[m];
    if (esperado !== undefined && porMateria[m] !== esperado) {
      falha(
        `Matéria "${m}": deve ter ${esperado} questões (tem ${porMateria[m]}).`
      );
    }
  }

  if (isFreeTotal !== IS_FREE_ESPERADO) {
    falha(
      `Total de questões gratuitas (isFree) deve ser ${IS_FREE_ESPERADO} (tem ${isFreeTotal}).`
    );
  }

  if (visualTotal !== VISUAIS_ESPERADO) {
    falha(
      `Total de questões visuais deve ser ${VISUAIS_ESPERADO} (tem ${visualTotal}).`
    );
  }

  if (guiaCards !== GUIA_CARDS_ESPERADOS) {
    falha(
      `Total de cards do guia deve ser ${GUIA_CARDS_ESPERADOS} (tem ${guiaCards}).`
    );
  }

  if (problemas.length > 0) {
    console.error(`\n✗ Validação falhou com ${problemas.length} problema(s):\n`);
    for (const p of problemas) console.error(`  - ${p}`);
    console.error('');
    process.exit(1);
  }

  console.log('\n✓ Banco de questões e guia válidos.\n');
  console.log(`Total de questões: ${total}`);
  console.log('\nPor matéria:');
  for (const m of MATERIAS) {
    console.log(`  ${m.padEnd(20)} ${porMateria[m]}`);
  }
  console.log(
    `\nQuestões visuais: ${visualTotal} (rótulo: ${rotuloTotal}, painel: ${painelTotal})`
  );
  console.log(`Questões gratuitas (isFree): ${isFreeTotal}`);
  console.log(`\nGuia Rápido: ${guiaCards} cards em 5 módulos`);
  console.log('');
  process.exit(0);
}

main();
