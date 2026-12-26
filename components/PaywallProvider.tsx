import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { PaywallModal } from '@/components/PaywallModal';
import { useProStatus } from '@/hooks/useProStatus';

type PaywallContextValue = {
  /** Indica se o modal de assinatura está visível. */
  visivel: boolean;
  /**
   * Abre o paywall (bloqueio premium). O `contexto` opcional identifica de onde
   * o paywall foi acionado (ex.: 'placas'); FEAT-005 vai estreitar o tipo para
   * uma união e usar o valor para personalizar o modal.
   */
  abrirPaywall: (contexto?: string) => void;
  /** Fecha o paywall. */
  fecharPaywall: () => void;
  /** Usuário tem acesso Pro. */
  isPro: boolean;
  /** Carregando o status Pro inicial. */
  loading: boolean;
  /** Inicia a compra do "Passe 90 dias". */
  comprarPasse90dias: () => Promise<void>;
  /** Restaura compras anteriores. Retorna true se liberou o Pro. */
  restaurar: () => Promise<boolean>;
};

const PaywallContext = createContext<PaywallContextValue | null>(null);

/**
 * Provedor global do paywall. É a fonte única do status Pro (via useProStatus)
 * e monta o PaywallModal uma única vez na raiz, para que qualquer tela possa
 * chamar abrirPaywall() e consultar isPro.
 */
export function PaywallProvider({ children }: { children: ReactNode }) {
  const [visivel, setVisivel] = useState(false);
  // Guarda o contexto de origem do paywall. FEAT-005 vai consumi-lo no modal;
  // por ora é apenas armazenado para manter a assinatura compatível.
  const [, setContexto] = useState<string | undefined>(undefined);
  const { isPro, loading, comprarPasse90dias, restaurar } = useProStatus();

  const abrirPaywall = useCallback((contexto?: string) => {
    setContexto(contexto);
    setVisivel(true);
  }, []);
  const fecharPaywall = useCallback(() => setVisivel(false), []);

  const value = useMemo<PaywallContextValue>(
    () => ({
      visivel,
      abrirPaywall,
      fecharPaywall,
      isPro,
      loading,
      comprarPasse90dias,
      restaurar,
    }),
    [
      visivel,
      abrirPaywall,
      fecharPaywall,
      isPro,
      loading,
      comprarPasse90dias,
      restaurar,
    ],
  );

  return (
    <PaywallContext.Provider value={value}>
      {children}
      <PaywallModal
        visivel={visivel}
        aoFechar={fecharPaywall}
        comprarPasse90dias={comprarPasse90dias}
        restaurar={restaurar}
      />
    </PaywallContext.Provider>
  );
}

/** Hook para acessar o paywall a partir de qualquer tela. */
export function usePaywall(): PaywallContextValue {
  const ctx = useContext(PaywallContext);
  if (!ctx) {
    throw new Error('usePaywall deve ser usado dentro de um PaywallProvider.');
  }
  return ctx;
}
