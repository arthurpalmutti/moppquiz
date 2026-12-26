import Constants from 'expo-constants';

/**
 * Identificadores centralizados da monetização (RevenueCat).
 *
 * Mantemos aqui, num único lugar, os ids de produto / entitlement / oferta
 * para que telas, hooks e o app.json (bloco `extra`) usem os mesmos valores.
 * A chave de API do RevenueCat vive em app.json -> expo.extra.revenuecat.
 */

/** Identificador do entitlement que libera a versão Pro. */
export const ENTITLEMENT_PRO = 'pro';

/** Identificador da oferta padrão configurada no RevenueCat. */
export const OFFERING_PADRAO = 'default';

/**
 * Identificador do pacote (package) dentro da oferta padrão que corresponde
 * ao "Passe 90 dias". Quando a oferta não é encontrada, o hook cai no
 * primeiro pacote disponível (availablePackages[0]).
 */
export const PACKAGE_PASSE_90_DIAS = 'passe_90_dias';

/** Nome comercial do produto exibido ao usuário (pt-BR). */
export const PRODUTO_NOME = 'MOPP Completo';

/** Preço de referência exibido no paywall (pt-BR). */
export const PRODUTO_PRECO = 'R$ 29,90';

/**
 * Descrição da natureza da compra (pt-BR). É um PAGAMENTO ÚNICO que libera o
 * acesso por 90 dias, SEM renovação automática — não é assinatura/mensalidade.
 */
export const PRODUTO_DESCRICAO =
  'Pagamento único · Acesso completo por 90 dias, sem renovação automática';

/** Selo curto de destaque: deixa claro que não há mensalidade. */
export const PRODUTO_SELO = 'SEM MENSALIDADE';

type RevenueCatExtra = {
  /** Chave de API do RevenueCat (Android: Google Play). Vazia em dev. */
  apiKey?: string;
  entitlement?: string;
  offering?: string;
  package?: string;
};

/** Lê o bloco `extra.revenuecat` resolvido do app.json via expo-constants. */
function lerExtra(): RevenueCatExtra {
  const extra = Constants.expoConfig?.extra as
    | { revenuecat?: RevenueCatExtra }
    | undefined;
  return extra?.revenuecat ?? {};
}

/**
 * Retorna a chave de API do RevenueCat se configurada, ou `null` caso
 * contrário. Uma string vazia ou com o placeholder é tratada como ausente,
 * o que faz o hook usar o fallback de desenvolvimento.
 */
export function obterApiKey(): string | null {
  const chave = lerExtra().apiKey?.trim();
  if (!chave || chave.startsWith('COLOQUE_')) {
    return null;
  }
  return chave;
}

/** Entitlement configurado (app.json) ou o padrão. */
export function obterEntitlement(): string {
  return lerExtra().entitlement?.trim() || ENTITLEMENT_PRO;
}

/** Identificador do pacote configurado (app.json) ou o padrão. */
export function obterPackageId(): string {
  return lerExtra().package?.trim() || PACKAGE_PASSE_90_DIAS;
}

/** Identificador da oferta configurada (app.json) ou o padrão. */
export function obterOfferingId(): string {
  return lerExtra().offering?.trim() || OFFERING_PADRAO;
}
