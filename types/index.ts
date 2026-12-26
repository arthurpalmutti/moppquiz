// Tipos centrais do domínio do Simulado MOPP.
// Todo o texto voltado ao usuário final é em pt-BR.

// Os quatro módulos oficiais do curso MOPP (grade de 50h), conforme a Portaria
// SENATRAN 923/2025. Esta união é a única fonte da verdade das matérias.
export type Materia =
  | 'legislacao'
  | 'direcao_defensiva'
  | 'produtos_perigosos'
  | 'prevencao_incendio';

// Uma questão do simulado.
export interface Questao {
  id: string;
  materia: Materia;
  enunciado: string;
  alternativas: string[];
  // Índice (base 0) da alternativa correta dentro de `alternativas`.
  corretaIndex: number;
  explicacao: string;
  // Conteúdo gratuito (true) ou exclusivo da versão Pro (false).
  isFree: boolean;
  // Placa opcional exibida junto da questão (ver QuestaoVisual).
  visual?: QuestaoVisual;
}

// Elemento visual de uma questão: ou um rótulo de risco (por classe) ou um
// painel de segurança ONU (número de risco + número ONU). União discriminada
// por `tipo`.
export type QuestaoVisual =
  | { tipo: 'rotulo'; classe: string }
  | { tipo: 'painel'; numeroRisco: string; numeroOnu: string };

// Discriminador do tipo de placa.
// 'rotulo' => rótulo de risco por classe (losango da classe/subclasse).
// 'painel' => painel de segurança laranja (número de risco + número ONU).
export type TipoPlaca = 'rotulo' | 'painel';

// Campos comuns a qualquer placa.
interface PlacaBase {
  id: string;
  nome: string;
  risco: string;
  isFree: boolean;
  cor?: string;
}

// Rótulo de risco identificado pela classe/subclasse (ex.: '1', '2.1', '4.3').
export interface PlacaRotulo extends PlacaBase {
  tipo: 'rotulo';
  classe: string;
  // Exemplos de cargas reais que carregam este rótulo.
  exemplos: string;
  // O que fazer em caso de emergência com este tipo de carga.
  emergencia: string;
}

// Painel de segurança laranja: número de risco em cima, número ONU embaixo.
export interface PlacaPainel extends PlacaBase {
  tipo: 'painel';
  // Número de risco (ex.: '33', 'X88', '268').
  numeroRisco: string;
  // Número ONU de quatro dígitos (ex.: '1203').
  numeroOnu: string;
}

// Uma placa pode ser um rótulo de risco ou um painel ONU.
export type Placa = PlacaRotulo | PlacaPainel;

// Modo de execução do simulado.
export type ModoSimulado =
  | 'rapido'
  | 'completo'
  | 'materia'
  | 'revisao_erros';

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

// Um cartão de estudo dentro de um módulo do Guia Rápido.
export interface GuiaCard {
  titulo: string;
  bullets: string[];
  // Dica rápida exibida na caixa "Macete de Prova".
  macete?: string;
}

// Um módulo do Guia Rápido.
export interface GuiaModulo {
  slug: string;
  titulo: string;
  descricao: string;
  // Conteúdo gratuito (true) ou exclusivo da versão Pro (false).
  isFree: boolean;
  // Matéria relacionada, para conectar o guia aos simulados.
  materiaRelacionada?: Materia;
  cards: GuiaCard[];
}
