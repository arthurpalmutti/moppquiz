# Imagens oficiais dos rótulos de risco (ABNT NBR 7500)

Este diretório guarda os PNGs oficiais dos 15 rótulos de risco (losangos de
classe/subclasse). Enquanto os arquivos não estiverem presentes, o app
renderiza o **fallback em SVG** (vetor) desenhado em
`components/placas/RotuloRisco.tsx` — nenhum arquivo ausente é referenciado,
então o bundler do Metro continua funcionando normalmente.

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

## Como ativar as imagens

1. Adicione os PNGs neste diretório com os nomes exatos da tabela acima (pode
   adicionar só algumas classes de cada vez).
2. Abra `components/placas/rotuloImagens.ts` e **descomente** as linhas
   `require('@/assets/images/placas/classe_X.png')` correspondentes aos
   arquivos que você adicionou.

O componente `RotuloRisco` consulta o mapa `PLACA_IMAGENS`: se a classe tiver
um PNG registrado, renderiza `<Image resizeMode="contain" />`; caso contrário,
cai no fallback em SVG.

> Importante: nunca descomente uma linha `require()` sem ter o PNG
> correspondente no diretório — um `require()` de arquivo inexistente quebra o
> bundler do Metro.
