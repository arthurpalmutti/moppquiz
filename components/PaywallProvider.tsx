import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { PaywallModal } from '@/components/PaywallModal';
import { useProStatus } from '@/hooks/useProStatus';

/**
 * Contexto de origem do paywall. Identifica de onde o bloqueio premium foi
 * acionado para que o PaywallModal mostre um título personalizado e de alta
 * conversão. 'default' é o fallback genérico.
 */
export type PaywallContext =
  | 'default'
  | 'produtos_perigosos'
  | 'revisao_erros'
  | 'placas'
  | 'guia'
  | 'prova_completa'
  | 'materia';

type PaywallContextValue = {
  /** Indica se o modal de acesso premium está visível. */
  visivel: boolean;
  /**
   * Abre o paywall (bloqueio premium). O `contexto` opcional (padrão 'default')
   * identifica de onde o paywall foi acionado e personaliza o título do modal.
   */
  abrirPaywall: (contexto?: PaywallContext) => void;
  /** Fecha o paywall. */
  fecharPaywall: () => void;
  /** Usuário tem acesso completo (Pro). */
  isPro: boolean;
  /** Carregando o status Pro inicial. */
  loading: boolean;
  /**
   * Inicia a compra do acesso completo (pagamento único). O sufixo do nome
   * vem do pacote de loja ('passe_90_dias'); não é texto exibido ao usuário.
   */
  comprarPasse90dias: () => Promise<void>;
  /** Restaura compras anteriores. Retorna true se liberou o acesso. */
  restaurar: () => Promise<boolean>;
  /**
   * Helper APENAS de desenvolvimento: força o status Pro local (grava a flag
   * @mopp/pro_dev) e atualiza o estado em memória. Fora do fallback de dev é
   * um no-op. Usado pelos "Controles de Teste (DEV)" em Ajustes.
   */
  definirProDev: (valor: boolean) => Promise<void>;
};

const PaywallReactContext = createContext<PaywallContextValue | null>(null);

/**
 * Provedor global do paywall. É a fonte única do status Pro (via useProStatus)
 * e monta o PaywallModal uma única vez na raiz, para que qualquer tela possa
 * chamar abrirPaywall() e consultar isPro.
 */
export function PaywallProvider({ children }: { children: ReactNode }) {
  const [visivel, setVisivel] = useState(false);
  // Contexto de origem, consumido pelo PaywallModal para o título.
  const [contexto, setContexto] = useState<PaywallContext>('default');
  const { isPro, loading, comprarPasse90dias, restaurar, definirProDev } =
    useProStatus();

  const abrirPaywall = useCallback((proximoContexto: PaywallContext = 'default') => {
    setContexto(proximoContexto);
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
      definirProDev,
    }),
    [
      visivel,
      abrirPaywall,
      fecharPaywall,
      isPro,
      loading,
      comprarPasse90dias,
      restaurar,
      definirProDev,
    ],
  );

  return (
    <PaywallReactContext.Provider value={value}>
      {children}
      <PaywallModal
        visivel={visivel}
        contexto={contexto}
        aoFechar={fecharPaywall}
        comprarPasse90dias={comprarPasse90dias}
        restaurar={restaurar}
      />
    </PaywallReactContext.Provider>
  );
}

/** Hook para acessar o paywall a partir de qualquer tela. */
export function usePaywall(): PaywallContextValue {
  const ctx = useContext(PaywallReactContext);
  if (!ctx) {
    throw new Error('usePaywall deve ser usado dentro de um PaywallProvider.');
  }
  return ctx;
}
