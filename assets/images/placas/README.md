# Imagens oficiais dos rótulos de risco (ABNT NBR 7500)

Este diretório guarda os PNGs oficiais dos 15 rótulos de risco (losangos de
classe/subclasse). Os 15 arquivos já estão presentes e **ativos**: o app
renderiza a imagem oficial via `components/placas/rotuloImagens.ts`
(`PLACA_IMAGENS`). O **fallback em SVG** (vetor) desenhado em
`components/placas/RotuloRisco.tsx` continua disponível para qualquer classe
que não tenha PNG registrado, garantindo que o bundler do Metro nunca referencie
um arquivo ausente.

## Arquivos esperados (nomes exatos)

Coloque os 15 PNGs abaixo neste diretório, exatamente com estes nomes:

| Arquivo             | Classe | Descrição                                   |
| ------------------- | ------ | ------------------------------------------- |
| `classe_1.png`      | 1      | Explosivos                                  |
| `classe_2_1.png`    | 2.1    | Gases inflamáveis                           |
| `classe_2_2.png`    | 2.2    | Gases não inflamáveis e não tóxicos         |
| `classe_2_3.png`    | 2.3    | Gases tóxicos                               |
| `classe_3.png`      | 3      | Líquidos inflamáveis                        |
| `classe_4_1.png`    | 4.1    | Sólidos inflamáveis                         |
| `classe_4_2.png`    | 4.2    | Combustão espontânea                        |
| `classe_4_3.png`    | 4.3    | Perigoso quando molhado                     |
| `classe_5_1.png`    | 5.1    | Oxidantes                                   |
| `classe_5_2.png`    | 5.2    | Peróxidos orgânicos                         |
| `classe_6_1.png`    | 6.1    | Tóxicos                                     |
| `classe_6_2.png`    | 6.2    | Infectantes                                 |
| `classe_7.png`      | 7      | Radioativos                                 |
| `classe_8.png`      | 8      | Corrosivos                                  |
| `classe_9.png`      | 9      | Diversos                                    |

Observe o mapeamento de ponto para sublinhado no nome: a classe `4.1` vira
`classe_4_1.png`, a `6.1` vira `classe_6_1.png`, e assim por diante.

## Formato recomendado

- PNG **quadrado**, ~**512x512** px.
- Fundo **transparente** ou **branco**.
- As imagens são exibidas com `resizeMode="contain"`, então proporção quadrada
  evita distorção e mantém o losango centralizado.

## Manutenção das imagens

Os 15 PNGs já estão registrados em `components/placas/rotuloImagens.ts`, cada
classe com seu `require('@/assets/images/placas/classe_X.png')`. Para trocar uma
imagem, basta substituir o PNG no diretório mantendo o mesmo nome exato da
tabela acima.

O componente `RotuloRisco` consulta o mapa `PLACA_IMAGENS`: se a classe tiver
um PNG registrado, renderiza `<Image resizeMode="contain" />`; caso contrário,
cai no fallback em SVG.

> Importante: nunca registre uma linha `require()` em `rotuloImagens.ts` sem ter
> o PNG correspondente no diretório — um `require()` de arquivo inexistente
> quebra o bundler do Metro.
