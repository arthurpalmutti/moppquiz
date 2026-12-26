/**
 * Mapa estático de imagens oficiais dos rótulos de risco (ABNT NBR 7500).
 *
 * O React Native/Metro exige que `require(...)` de imagens receba um caminho
 * literal estático, e um `require()` de arquivo inexistente QUEBRA o bundler.
 * Os 15 PNGs oficiais já estão em `assets/images/placas/`, então este mapa
 * está ATIVO para todas as classes: o componente `RotuloRisco` renderiza a
 * imagem oficial (`<Image resizeMode="contain" />`). O fallback em SVG (vetor)
 * continua disponível para qualquer classe que eventualmente não tenha PNG
 * registrado aqui.
 *
 * MANUTENÇÃO DAS IMAGENS OFICIAIS
 * -------------------------------
 * 1. Os 15 PNGs ficam em `assets/images/placas/` com os nomes exatos abaixo
 *    (ver também `assets/images/placas/README.md`). Recomenda-se PNG quadrado
 *    ~512x512, fundo transparente ou branco, renderizado com resizeMode
 *    "contain".
 * 2. Cada entrada do objeto `PLACA_IMAGENS` abaixo faz `require(...)` do PNG
 *    correspondente. Nunca adicione uma linha `require()` sem ter o PNG no
 *    diretório — um `require()` de arquivo inexistente quebra o bundler.
 *
 * Mapeamento classe -> arquivo:
 *   '1'   -> classe_1.png     (Explosivos)
 *   '2.1' -> classe_2_1.png   (Gases inflamáveis)
 *   '2.2' -> classe_2_2.png   (Gases não inflamáveis e não tóxicos)
 *   '2.3' -> classe_2_3.png   (Gases tóxicos)
 *   '3'   -> classe_3.png     (Líquidos inflamáveis)
 *   '4.1' -> classe_4_1.png   (Sólidos inflamáveis)
 *   '4.2' -> classe_4_2.png   (Combustão espontânea)
 *   '4.3' -> classe_4_3.png   (Perigoso quando molhado)
 *   '5.1' -> classe_5_1.png   (Oxidantes)
 *   '5.2' -> classe_5_2.png   (Peróxidos orgânicos)
 *   '6.1' -> classe_6_1.png   (Tóxicos)
 *   '6.2' -> classe_6_2.png   (Infectantes)
 *   '7'   -> classe_7.png     (Radioativos)
 *   '8'   -> classe_8.png     (Corrosivos)
 *   '9'   -> classe_9.png     (Diversos)
 */

/**
 * Chave é a classe/subclasse ('1', '2.1', ..., '9'); valor é o módulo da
 * imagem retornado por `require()`. Parcial de propósito: classes sem PNG
 * registrado caem no fallback SVG.
 */
export const PLACA_IMAGENS: Partial<Record<string, number>> = {
  // ─── PNGs oficiais ativos (os 15 arquivos estão em assets/images/placas/) ──
  '1': require('@/assets/images/placas/classe_1.png'),
  '2.1': require('@/assets/images/placas/classe_2_1.png'),
  '2.2': require('@/assets/images/placas/classe_2_2.png'),
  '2.3': require('@/assets/images/placas/classe_2_3.png'),
  '3': require('@/assets/images/placas/classe_3.png'),
  '4.1': require('@/assets/images/placas/classe_4_1.png'),
  '4.2': require('@/assets/images/placas/classe_4_2.png'),
  '4.3': require('@/assets/images/placas/classe_4_3.png'),
  '5.1': require('@/assets/images/placas/classe_5_1.png'),
  '5.2': require('@/assets/images/placas/classe_5_2.png'),
  '6.1': require('@/assets/images/placas/classe_6_1.png'),
  '6.2': require('@/assets/images/placas/classe_6_2.png'),
  '7': require('@/assets/images/placas/classe_7.png'),
  '8': require('@/assets/images/placas/classe_8.png'),
  '9': require('@/assets/images/placas/classe_9.png'),
};
