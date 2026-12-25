import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type PaywallContextValue = {
  /** Indica se o modal de assinatura está visível. */
  visivel: boolean;
  /** Abre o paywall (bloqueio premium). */
  abrirPaywall: () => void;
  /** Fecha o paywall. */
  fecharPaywall: () => void;
};

const PaywallContext = createContext<PaywallContextValue | null>(null);

/**
 * Provedor global do paywall. Por enquanto expõe apenas o estado de
 * visibilidade; o componente visual (PaywallModal) é implementado na FEAT-004.
 */
export function PaywallProvider({ children }: { children: ReactNode }) {
  const [visivel, setVisivel] = useState(false);

  const abrirPaywall = useCallback(() => setVisivel(true), []);
  const fecharPaywall = useCallback(() => setVisivel(false), []);

  const value = useMemo<PaywallContextValue>(
    () => ({ visivel, abrirPaywall, fecharPaywall }),
    [visivel, abrirPaywall, fecharPaywall],
  );

  return <PaywallContext.Provider value={value}>{children}</PaywallContext.Provider>;
}

/** Hook para acessar o paywall a partir de qualquer tela. */
export function usePaywall(): PaywallContextValue {
  const ctx = useContext(PaywallContext);
  if (!ctx) {
    throw new Error('usePaywall deve ser usado dentro de um PaywallProvider.');
  }
  return ctx;
}
