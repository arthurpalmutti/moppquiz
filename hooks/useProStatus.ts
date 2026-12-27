import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import Purchases from 'react-native-purchases';
import type { PurchasesPackage } from 'react-native-purchases';

import {
  obterApiKey,
  obterEntitlement,
  obterOfferingId,
  obterPackageId,
} from '@/lib/purchases';

/**
 * Chave do AsyncStorage usada pelo FALLBACK DE DESENVOLVIMENTO.
 *
 * Quando nenhuma chave de API do RevenueCat está configurada (app.json ->
 * expo.extra.revenuecat.apiKey) OU quando rodamos em __DEV__, as chamadas ao
 * SDK são ignoradas e o status Pro é persistido localmente aqui. Isso permite
 * exercitar os fluxos de compra/restauração sem credenciais reais: "comprar"
 * grava a flag como true, "restaurar" lê a flag. Em produção com a chave
 * configurada, este caminho é ignorado e os entitlements reais são usados.
 */
const CHAVE_PRO_DEV = '@mopp/pro_dev';

type ProStatus = {
  /** Usuário tem acesso Pro (entitlement ativo ou flag de dev). */
  isPro: boolean;
  /** Carregando o estado inicial (configuração / leitura de entitlements). */
  loading: boolean;
  /**
   * Inicia a compra do acesso completo (pagamento único). O sufixo do nome
   * vem do pacote de loja ('passe_90_dias'); não é texto exibido ao usuário.
   */
  comprarPasse90dias: () => Promise<void>;
  /** Restaura compras anteriores. Retorna true se o Pro foi liberado. */
  restaurar: () => Promise<boolean>;
  /**
   * Helper APENAS de desenvolvimento: define o status Pro local. Só tem efeito
   * sob o fallback de dev (sem chave de API ou em __DEV__); em produção é um
   * no-op. Grava a flag @mopp/pro_dev e atualiza o estado em memória para que a
   * UI reflita a mudança imediatamente.
   */
  definirProDev: (valor: boolean) => Promise<void>;
};

/**
 * Decide se usamos o fallback de desenvolvimento em vez do SDK real.
 * Verdadeiro quando não há chave de API ou quando estamos em __DEV__.
 */
function usarFallbackDev(): boolean {
  return __DEV__ || obterApiKey() === null;
}

export function useProStatus(): ProStatus {
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(true);
  // Evita reconfigurar o SDK mais de uma vez.
  const configuradoRef = useRef(false);

  // --- Fallback de desenvolvimento (AsyncStorage) ---------------------------
  const lerFlagDev = useCallback(async (): Promise<boolean> => {
    try {
      return (await AsyncStorage.getItem(CHAVE_PRO_DEV)) === 'true';
    } catch {
      return false;
    }
  }, []);

  const gravarFlagDev = useCallback(async (valor: boolean): Promise<void> => {
    try {
      await AsyncStorage.setItem(CHAVE_PRO_DEV, valor ? 'true' : 'false');
    } catch {
      // Ignora falhas de escrita; o estado em memória ainda reflete a compra.
    }
  }, []);

  // --- Entitlements reais (RevenueCat) --------------------------------------
  const configurarSeNecessario = useCallback(() => {
    if (configuradoRef.current) {
      return;
    }
    const apiKey = obterApiKey();
    if (apiKey) {
      Purchases.configure({ apiKey });
      configuradoRef.current = true;
    }
  }, []);

  const entitlementAtivo = useCallback(
    (entitlements: { [key: string]: unknown }): boolean =>
      Boolean(entitlements[obterEntitlement()]),
    [],
  );

  // Estado inicial: fallback de dev lê a flag; produção lê os entitlements.
  useEffect(() => {
    let ativo = true;

    async function carregar() {
      if (usarFallbackDev()) {
        const pro = await lerFlagDev();
        if (ativo) {
          setIsPro(pro);
          setLoading(false);
        }
        return;
      }

      try {
        configurarSeNecessario();
        const info = await Purchases.getCustomerInfo();
        if (ativo) {
          setIsPro(entitlementAtivo(info.entitlements.active));
        }
      } catch {
        if (ativo) {
          setIsPro(false);
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    }

    void carregar();
    return () => {
      ativo = false;
    };
  }, [configurarSeNecessario, entitlementAtivo, lerFlagDev]);

  const comprarPasse90dias = useCallback(async (): Promise<void> => {
    // FALLBACK DE DEV: "compra" apenas grava a flag local e libera o Pro.
    if (usarFallbackDev()) {
      await gravarFlagDev(true);
      setIsPro(true);
      return;
    }

    configurarSeNecessario();
    const ofertas = await Purchases.getOfferings();
    const oferta = ofertas.all[obterOfferingId()] ?? ofertas.current;
    if (!oferta) {
      throw new Error('Nenhuma oferta disponível no momento.');
    }

    const pacote: PurchasesPackage | undefined =
      oferta.availablePackages.find(
        (p) => p.identifier === obterPackageId(),
      ) ?? oferta.availablePackages[0];
    if (!pacote) {
      throw new Error('Pacote de acesso completo indisponível.');
    }

    const { customerInfo } = await Purchases.purchasePackage(pacote);
    setIsPro(entitlementAtivo(customerInfo.entitlements.active));
  }, [configurarSeNecessario, entitlementAtivo, gravarFlagDev]);

  const restaurar = useCallback(async (): Promise<boolean> => {
    // FALLBACK DE DEV: restaura lendo a flag local gravada por uma "compra".
    if (usarFallbackDev()) {
      const pro = await lerFlagDev();
      setIsPro(pro);
      return pro;
    }

    configurarSeNecessario();
    const info = await Purchases.restorePurchases();
    const pro = entitlementAtivo(info.entitlements.active);
    setIsPro(pro);
    return pro;
  }, [configurarSeNecessario, entitlementAtivo, lerFlagDev]);

  const definirProDev = useCallback(
    async (valor: boolean): Promise<void> => {
      // Fora do fallback de dev não mexemos em entitlements reais.
      if (!usarFallbackDev()) {
        return;
      }
      await gravarFlagDev(valor);
      setIsPro(valor);
    },
    [gravarFlagDev],
  );

  return { isPro, loading, comprarPasse90dias, restaurar, definirProDev };
}
