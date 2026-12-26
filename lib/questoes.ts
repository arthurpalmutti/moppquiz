// Acervo modular de questões do Simulado MOPP.
//
// O banco de questões é dividido em um arquivo JSON por matéria (mais o arquivo
// de questões visuais), importados ESTATICAMENTE abaixo — sem require/glob
// dinâmico, para que o Metro empacote cada arquivo em build. Este módulo
// concatena todos os arquivos em um único array `QUESTOES` na ordem estável das
// matérias e expõe helpers tipados para o restante do app.

import direcaoDefensiva from '@/assets/data/questoes/direcao_defensiva.json';
import legislacao from '@/assets/data/questoes/legislacao.json';
import meioAmbiente from '@/assets/data/questoes/meio_ambiente.json';
import primeirosSocorros from '@/assets/data/questoes/primeiros_socorros.json';
import produtosPerigosos from '@/assets/data/questoes/produtos_perigosos.json';
import visuais from '@/assets/data/questoes/visuais.json';

import type { Materia, Questao } from '@/types';

// Ordem estável das matérias: legislacao, direcao_defensiva, primeiros_socorros,
// meio_ambiente, produtos_perigosos e, por fim, as questões visuais.
export const QUESTOES: Questao[] = [
  ...(legislacao as unknown as Questao[]),
  ...(direcaoDefensiva as unknown as Questao[]),
  ...(primeirosSocorros as unknown as Questao[]),
  ...(meioAmbiente as unknown as Questao[]),
  ...(produtosPerigosos as unknown as Questao[]),
  ...(visuais as unknown as Questao[]),
];

// Retorna o acervo completo de questões empacotadas, tipado como Questao[].
export function getQuestoes(): Questao[] {
  return QUESTOES;
}

// Retorna apenas as questões da matéria informada, preservando a ordem do acervo.
export function getQuestoesPorMateria(materia: Materia): Questao[] {
  return QUESTOES.filter((q) => q.materia === materia);
}
