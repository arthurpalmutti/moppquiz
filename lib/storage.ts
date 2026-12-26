// Serviço de persistência local baseado em AsyncStorage.
// Guarda o histórico de simulados, os ids de questões erradas, as placas
// memorizadas, os guias lidos e o contador de simulados completos gratuitos.
// Todas as leituras são tolerantes a armazenamento vazio ou corrompido:
// nunca lançam exceção, retornando valores padrão em caso de falha.

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Historico, ResultadoSimulado } from '@/types';

// Chaves namespaced para evitar colisão com outras libs.
const CHAVE_HISTORICO = '@mopp/historico';
const CHAVE_ERROS = '@mopp/erros';
const CHAVE_PLACAS_MEMORIZADAS = '@mopp/placas_memorizadas';
const CHAVE_GUIAS_LIDOS = '@mopp/guias_lidos';
const CHAVE_FREE_FULL_EXAMS = '@mopp/free_full_exams_used';

// Lê um array de strings de uma chave. Retorna [] em qualquer falha.
async function lerListaStrings(chave: string): Promise<string[]> {
  try {
    const bruto = await AsyncStorage.getItem(chave);
    if (!bruto) {
      return [];
    }
    const parsed = JSON.parse(bruto);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

// Lê e desserializa o histórico. Retorna [] em qualquer falha.
export async function getHistorico(): Promise<Historico> {
  try {
    const bruto = await AsyncStorage.getItem(CHAVE_HISTORICO);
    if (!bruto) {
      return [];
    }
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? (parsed as Historico) : [];
  } catch {
    return [];
  }
}

// Acrescenta um resultado ao histórico existente.
export async function salvarResultado(r: ResultadoSimulado): Promise<void> {
  try {
    const historico = await getHistorico();
    historico.push(r);
    await AsyncStorage.setItem(CHAVE_HISTORICO, JSON.stringify(historico));
  } catch {
    // Falha de escrita é silenciosa: o app segue funcionando sem persistir.
  }
}

// Lê os ids de questões respondidas erradas. Retorna [] em qualquer falha.
export async function getErros(): Promise<string[]> {
  return lerListaStrings(CHAVE_ERROS);
}

// Registra ids de questões erradas, mantendo a lista deduplicada.
export async function registrarErros(ids: string[]): Promise<void> {
  try {
    const atuais = await getErros();
    const unicos = Array.from(new Set([...atuais, ...ids]));
    await AsyncStorage.setItem(CHAVE_ERROS, JSON.stringify(unicos));
  } catch {
    // Falha de escrita é silenciosa.
  }
}

// Remove um id da lista de erros (quando a questão é acertada na revisão).
export async function removerErro(id: string): Promise<void> {
  await removerErros([id]);
}

// Remove vários ids da lista de erros de uma só vez.
export async function removerErros(ids: string[]): Promise<void> {
  try {
    const remover = new Set(ids);
    const atuais = await getErros();
    const restantes = atuais.filter((id) => !remover.has(id));
    await AsyncStorage.setItem(CHAVE_ERROS, JSON.stringify(restantes));
  } catch {
    // Falha de escrita é silenciosa.
  }
}

// Lê os ids das placas marcadas como memorizadas. Retorna [] em qualquer falha.
export async function getPlacasMemorizadas(): Promise<string[]> {
  return lerListaStrings(CHAVE_PLACAS_MEMORIZADAS);
}

// Indica se uma placa específica está marcada como memorizada.
export async function isPlacaMemorizada(id: string): Promise<boolean> {
  const memorizadas = await getPlacasMemorizadas();
  return memorizadas.includes(id);
}

// Alterna o estado de memorizada de uma placa e devolve o novo estado.
export async function togglePlacaMemorizada(id: string): Promise<boolean> {
  try {
    const atuais = await getPlacasMemorizadas();
    const marcada = atuais.includes(id);
    const proximas = marcada
      ? atuais.filter((x) => x !== id)
      : [...atuais, id];
    await AsyncStorage.setItem(
      CHAVE_PLACAS_MEMORIZADAS,
      JSON.stringify(proximas),
    );
    return !marcada;
  } catch {
    // Em caso de falha, mantém o estado atual (não memorizada por padrão).
    return false;
  }
}

// Lê os slugs dos módulos do Guia Rápido já lidos. Retorna [] em qualquer falha.
export async function getGuiasLidos(): Promise<string[]> {
  return lerListaStrings(CHAVE_GUIAS_LIDOS);
}

// Marca um módulo do Guia Rápido como lido, mantendo a lista deduplicada.
export async function marcarGuiaLido(slug: string): Promise<void> {
  try {
    const atuais = await getGuiasLidos();
    const unicos = Array.from(new Set([...atuais, slug]));
    await AsyncStorage.setItem(CHAVE_GUIAS_LIDOS, JSON.stringify(unicos));
  } catch {
    // Falha de escrita é silenciosa.
  }
}

// Lê o contador de simulados completos gratuitos já usados. Retorna 0 em falha.
export async function getFullExamsUsed(): Promise<number> {
  try {
    const bruto = await AsyncStorage.getItem(CHAVE_FREE_FULL_EXAMS);
    if (!bruto) {
      return 0;
    }
    const n = Number.parseInt(bruto, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

// Incrementa o contador de simulados completos gratuitos e devolve o novo valor.
export async function incrementarFullExamsUsed(): Promise<number> {
  try {
    const atual = await getFullExamsUsed();
    const proximo = atual + 1;
    await AsyncStorage.setItem(CHAVE_FREE_FULL_EXAMS, String(proximo));
    return proximo;
  } catch {
    return await getFullExamsUsed();
  }
}

// Zera o contador de simulados completos gratuitos (ex.: após liberar o Pro).
export async function resetFullExamsUsed(): Promise<void> {
  try {
    await AsyncStorage.setItem(CHAVE_FREE_FULL_EXAMS, '0');
  } catch {
    // Falha de escrita é silenciosa.
  }
}

// Remove todo o histórico persistido E os erros a revisar. Os erros são
// derivados dos simulados realizados; limpá-los junto mantém o painel inicial
// coerente (sem contador de "Erros a revisar" sobrando após limpar o histórico).
// Progresso de estudo do usuário (placas memorizadas e guias lidos) é preservado
// de propósito, assim como o contador de simulados completos gratuitos.
export async function limparHistorico(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([CHAVE_HISTORICO, CHAVE_ERROS]);
  } catch {
    // Falha de escrita é silenciosa.
  }
}
