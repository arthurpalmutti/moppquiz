// Tipos centrais do domínio do Simulado MOPP.
// Todo o texto voltado ao usuário final é em pt-BR.

// As cinco matérias cobradas no curso/prova MOPP.
export type Materia =
  | 'legislacao'
  | 'direcao_defensiva'
  | 'primeiros_socorros'
  | 'meio_ambiente'
  | 'produtos_perigosos';

// Uma questão do simulado.
export interface Questao {
  id: string;
  materia: Materia;
  enunciado: string;
  alternativas: string[];
  // Índice (base 0) da alternativa correta dentro de `alternativas`.
  respostaCorreta: number;
  explicacao: string;
  // Conteúdo gratuito (true) ou exclusivo da versão Pro (false).
  isFree: boolean;
}

// Uma placa / rótulo de risco ou painel ONU.
export interface Placa {
  id: string;
  classe: string;
  nome: string;
  risco: string;
  isFree: boolean;
  cor?: string;
  numeroOnu?: string;
}

// Modo de execução do simulado.
export type ModoSimulado = 'rapido' | 'completo' | 'materia';

// Resposta dada pelo usuário a uma questão.
export interface RespostaUsuario {
  questaoId: string;
  escolhaIndex: number;
  correta: boolean;
}

// Resultado completo de um simulado realizado.
export interface ResultadoSimulado {
  id: string;
  modo: ModoSimulado;
  materia?: Materia;
  // Data/hora em formato ISO 8601.
  data: string;
  total: number;
  acertos: number;
  respostas: RespostaUsuario[];
}

// Histórico de simulados realizados.
export type Historico = ResultadoSimulado[];
