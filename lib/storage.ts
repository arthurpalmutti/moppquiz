// Serviço de persistência local baseado em AsyncStorage.
// Guarda o histórico de simulados e os ids de questões erradas.
// Todas as leituras são tolerantes a armazenamento vazio ou corrompido:
// nunca lançam exceção, retornando valores padrão em caso de falha.

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Historico, ResultadoSimulado } from '@/types';

// Chaves namespaced para evitar colisão com outras libs.
const CHAVE_HISTORICO = '@mopp/historico';
const CHAVE_ERROS = '@mopp/erros';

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
  try {
    const bruto = await AsyncStorage.getItem(CHAVE_ERROS);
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

// Remove todo o histórico persistido E os erros a revisar. Os erros são
// derivados dos simulados realizados; limpá-los junto mantém o painel inicial
// coerente (sem contador de "Erros a revisar" sobrando após limpar o histórico).
export async function limparHistorico(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([CHAVE_HISTORICO, CHAVE_ERROS]);
  } catch {
    // Falha de escrita é silenciosa.
  }
}
