---
layout: "post"
title: "Como usar matemática para escolher a posição de jogadores em uma partida de League of Legends"
date: "2026-11-29T18:00:00-03:00"
description: "Como transformar a escolha de rotas em um problema de otimização e resolvê-lo com o algoritmo húngaro."
categories: [matemática]
tags: [otimização, algoritmo húngaro, League of Legends]
permalink: /matematica/rotas-no-league-of-legends/
math: true
---

## Um problema de otimização

Imagine que você reuniu seus amigos para uma partida de League of Legends, mas há um pequeno problema: eles não conseguem concordar sobre qual função cada um deveria jogar. Dois deles afirmam jogar apenas como atiradores, enquanto os outros três jogam em qualquer uma das cinco posições. Então, quem deveria jogar onde?

Uma das métricas utilizadas para mensurar o desempenho de um jogador em uma partida de League of Legends é o chamado KDA (kill/death/assist), calculado como a soma de abates e assistências dividida pelo total de mortes do jogador:

$$
\mathrm{KDA} = \frac{\text{abates} + \text{assistencias}}{\text{mortes}}
$$

Suponha que você tenha acesso ao histórico de partidas de cada um dos seus amigos. Calculando o KDA médio de cada jogador em cada rota, obtemos a seguinte tabela:

| Jogador / rota | Topo | Meio | Caçador | Atirador | Suporte |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Maria** | 2,1 | 3,4 | 4,2 | 3,0 | 2,5 |
| **João** | 3,2 | 2,8 | 3,9 | 4,1 | 2,7 |
| **Pedro** | 1,9 | 4,0 | 2,7 | 3,6 | 3,2 |
| **Caio** | 2,8 | 3,1 | 4,5 | 2,9 | 3,8 |
| **Luiz** | 3,5 | 2,6 | 3,3 | 4,3 | 2,4 |

Se quisermos maximizar o KDA para aumentar nossa chance de vitória, precisamos assumir os seguintes pressupostos:

- **Os jogadores estão em elos próximos.** Isso garante homogeneidade para a comparação. Não faz sentido dizer que um jogador tem um KDA melhor que outro em uma determinada posição quando um deles é diamante (ranking alto) e o outro é bronze (ranking baixo).
- **O KDA fornece uma boa aproximação do impacto global do jogador na partida.** O risco aqui é que um jogador pode ter KDA alto e não transferir isso em vitórias. Pode acontecer que o jogador seja muito conservador ou que não esteja disposto a tomar riscos em jogadas que ofereceriam vantagens significativas para o time. Nesse caso, ele mantém um KDA positivo apesar de sua contribuição geral ser baixa.
- **Todos os jogadores jogaram mais de uma dezena de partidas em cada posição.** Mais de uma dezena é uma forma genérica de dizer que deve haver jogos suficientes para estimar com confiança o KDA daquele jogador. Perceba, por exemplo, que um jogador pode ter um KDA altíssimo, mas isso ser fruto de poucos ou de um único jogo. Com um pouco de tratamento estatístico você pode inclusive quantificar a incerteza em cada KDA por jogador e rota, mas, por enquanto, vamos manter isso simples como meramente um problema de otimização.

## Chutando possíveis respostas

A partir da leitura da tabela, podemos começar escolhendo o maior valor de cada linha para determinar a posição de cada jogador.

| Jogador | Rota | KDA |
| --- | --- | ---: |
| **Maria** | Caçador | 4,2 |
| **João** | Atirador | 4,1 |
| **Pedro** | Meio | 4,0 |
| **Caio** | Caçador | 4,5 |
| **Luiz** | Atirador | 4,3 |

Note que algumas rotas, como caçador e atirador, possuem mais de um jogador ótimo. Por exemplo, caçador é simultaneamente a melhor rota de Maria e de Caio. Vamos corrigir isso. Note que, embora a melhor rota de ambos seja a mesma, o KDA de Caio é maior que o de Maria quando os dois jogam como caçadores. Podemos usar essa informação como critério de desempate:

1. Se as rotas de ambos os jogadores coincidirem, escolha o jogador com o maior KDA e atribua a rota a ele.
2. Vá para a linha do jogador restante e escolha a rota com o maior KDA para ele, ignorando as rotas já atribuídas.

Aplicando esse procedimento, obtemos:

| Jogador | Rota | KDA |
| --- | --- | ---: |
| **Maria** | Meio | 3,4 |
| **João** | **Topo** | 3,2 |
| **Pedro** | Meio | 4,0 |
| **Caio** | **Caçador** | 4,5 |
| **Luiz** | **Atirador** | 4,3 |

Novamente, temos uma colisão de rotas. No entanto, nada impede que apliquemos mais uma vez o passo anterior, escolhendo o melhor jogador entre Maria e Pedro para a rota do meio.

Ao final, temos uma configuração que define uma rota para cada jogador. Mas essa configuração é realmente a solução ótima? Esse método de escolha passo a passo gera o melhor resultado possível? A resposta, infelizmente, é não: o método apresentado não é o melhor método de escolher as rotas dos seus amigos. Para perceber isso, basta usarmos um contraexemplo. O KDA médio da configuração gerada por nossa estratégia é:

$$
4{,}5\ (\text{Caio}) + 4{,}3\ (\text{Luiz}) + 3{,}2\ (\text{Joao}) + 4{,}0\ (\text{Pedro}) + 2{,}5\ (\text{Maria}) = \frac{18{,}5}{5} = \mathbf{3{,}7}
$$

Note que, no exemplo anterior, quando escolhemos Caio em vez de Maria para a posição de caçador, deixamos de perceber que Caio é o melhor suporte entre os cinco jogadores. Assim, se atribuíssemos Maria à posição de caçadora, Caio ficaria livre para desempenhar a função de suporte, aumentando o KDA médio do time:

$$
3{,}8\ (\text{Caio}) + 4{,}3\ (\text{Luiz}) + 3{,}2\ (\text{Joao}) + 4{,}0\ (\text{Pedro}) + 4{,}2\ (\text{Maria}) = \frac{19{,}5}{5} = \mathbf{3{,}9}
$$

Quando selecionamos as melhores rotas comparando jogadores um a um, ficamos cegos à informação global. Ou seja, analisamos dois ou três jogadores e dizemos “dentre esses, esse cara é o melhor”, o que nos impede de perceber como atribuir essa rota para aquela pessoa afeta as escolhas restantes.

Isso mostra que o algoritmo que criamos (esse tipo de algoritmo é chamado de estratégia greedy ou gulosa) não pode fornecer sempre a melhor solução. O que fazemos? Uma opção seria calcular o KDA para todas as combinações possíveis. Como existem cinco rotas e cinco jogadores, na primeira escolha há cinco rotas e cinco jogadores para escolher; uma vez que fizemos essa, temos quatro jogadores e quatro rotas, depois três e três, e assim por diante. O número de combinações possíveis é:

$$
5 \cdot 4 \cdot 3 \cdot 2 \cdot 1 = 5! = 120 \text{ combinacoes}
$$

Bastante chato e extremamente lento para se fazer à mão. Precisamos de uma maneira mais eficiente de combinar jogadores de forma a maximizar nossa chance de vitória levando em consideração toda a informação da tabela.

## O algoritmo húngaro

Então, o que afinal de contas é o Algoritmo Húngaro? O Algoritmo Húngaro é um método de otimização combinatória que resolve um problema de atribuição de funções. Dizemos que ele é um método de otimização porque serve para maximizar ou minimizar uma função. Por exemplo, maximizar a probabilidade de vitória em um jogo ou minimizar o tempo de processamento de um programa em um computador. Por sua vez, ele é combinatório porque, para realizar a otimização, temos que combinar grupos de agentes e trabalhos.

Vamos tornar as coisas mais formais substituindo nossa tabela por uma matriz $A$. Note que essa matriz é apenas uma cópia dos valores da tabela (Maria continua sendo a primeira linha, João a segunda, e assim por diante); só estamos reescrevendo-a para trabalhar de forma mais matemática:

$$
\mathbf{A} = \begin{bmatrix}
2{,}1 & 3{,}4 & 4{,}2 & 3{,}0 & 2{,}5 \\
3{,}2 & 2{,}8 & 3{,}9 & 4{,}1 & 2{,}7 \\
1{,}9 & 4{,}0 & 2{,}7 & 3{,}6 & 3{,}2 \\
2{,}8 & 3{,}1 & 4{,}5 & 2{,}9 & 3{,}8 \\
3{,}5 & 2{,}6 & 3{,}3 & 4{,}3 & 2{,}4
\end{bmatrix}
$$

O algoritmo húngaro é um método de minimização de custos, mas o que queremos é maximizar a matriz $A$. Vamos a uma intuição: imagine que você quer maximizar o lucro de uma empresa, mas o algoritmo disponível minimiza custos. Se tratarmos o lucro como um custo negativo, minimizar esse “custo” é exatamente o mesmo que maximizar o lucro. Assim, usamos o fato de que maximizar uma função é equivalente a minimizar o seu oposto:

$$
\max [f(x)] = \min [-f(x)]
$$

Isso gera um segundo problema: o algoritmo húngaro depende de que todos os valores da matriz sejam positivos. Nesse caso, se subtrairmos todos os valores do máximo da matriz $A$, teremos uma matriz positiva com mínimo em zero. Vamos definir uma nova matriz $C$, ou matriz de custo:

$$
C = \max(\mathbf{A}) - \mathbf{A} =
\begin{bmatrix}
2{,}4 & 1{,}1 & 0{,}3 & 1{,}5 & 2{,}0 \\
1{,}3 & 1{,}7 & 0{,}6 & 0{,}4 & 1{,}8 \\
2{,}6 & 0{,}5 & 1{,}8 & 0{,}9 & 1{,}3 \\
1{,}7 & 1{,}4 & 0{,}0 & 1{,}6 & 0{,}7 \\
1{,}0 & 1{,}9 & 1{,}2 & 0{,}2 & 2{,}1
\end{bmatrix}
$$

Não se perca nas operações: o nosso objetivo é transformar uma matriz de ganho em uma matriz de custos. Estamos interessados na relação entre os KDA dos jogadores e não nos seus valores absolutos.

Note que não há diferença relativa para o problema original após multiplicar todos os valores por $-1$ e somar o máximo da matriz original: a distância relativa entre os valores permanece conservada (Caio continua sendo o melhor suporte, Maria permanece como a segunda melhor caçadora etc.; você pode checar isso por conta própria). O que fizemos foi redefinir o problema. Melhor na matriz $A$ é o maior valor (ou maior KDA) e melhor na matriz $C$ é o menor valor (ou menor custo). Como a matriz $C$ foi definida em termos de $A$ e, reciprocamente, podemos escrever $A$ como

$$
\mathbf{A} = \max(\mathbf{A}) - C
$$

então, quando minimizarmos a matriz de custo $C$, estaremos reciprocamente maximizando nossa matriz $A$ com os KDA de cada jogador.

O mínimo custo de uma linha é a melhor rota de um jogador considerado apenas localmente (ignorando os outros jogadores). Se subtrairmos esse valor mínimo de cada linha, geramos zeros que indicam os mínimos locais de cada jogador:

$$
C' = \begin{bmatrix}
2{,}1 & 0{,}8 & 0 & 1{,}2 & 1{,}7 \\
0{,}9 & 1{,}3 & 0{,}2 & 0 & 1{,}4 \\
2{,}1 & 0 & 1{,}3 & 0{,}4 & 0{,}8 \\
1{,}7 & 1{,}4 & 0 & 1{,}6 & 0{,}7 \\
0{,}8 & 1{,}7 & 1{,}0 & 0 & 1{,}9
\end{bmatrix}
$$

Agora, se subtrairmos o mínimo de cada coluna, teremos zeros que indicam os mínimos locais de cada rota:

$$
C'' = \begin{bmatrix}
1{,}3 & 0{,}8 & 0 & 1{,}2 & 1{,}0 \\
0{,}1 & 1{,}3 & 0{,}2 & 0 & 0{,}7 \\
1{,}3 & 0 & 1{,}3 & 0{,}4 & 0{,}1 \\
0{,}9 & 1{,}4 & 0 & 1{,}6 & 0 \\
0 & 1{,}7 & 1{,}0 & 0 & 1{,}2
\end{bmatrix}
$$

Subtraímos da matriz de custo o mínimo de cada linha e de cada coluna de forma a encontrar regiões de melhor escolha considerando tanto o melhor jogador em uma rota (coluna) quanto a melhor rota de cada jogador (linha). Isso gera automaticamente uma opção óbvia:

$$
C'' = \begin{bmatrix}
1{,}3 & 0{,}8 & 0 & 1{,}2 & 1{,}0 \\
0{,}1 & 1{,}3 & 0{,}2 & 0 & 0{,}7 \\
1{,}3 & \mathbf{0} & 1{,}3 & 0{,}4 & 0{,}1 \\
0{,}9 & 1{,}4 & 0 & 1{,}6 & 0 \\
0 & 1{,}7 & 1{,}0 & 0 & 1{,}2
\end{bmatrix}
$$

Esse zero em negrito indica que o jogador da terceira linha é o melhor na segunda rota isoladamente.

Olhando para a nossa tabela original, podemos atribuir diretamente a rota do meio (segunda coluna) ao jogador Pedro (terceira linha). Essa será com certeza a melhor escolha possível, já que simultaneamente: o meio é a melhor rota desse jogador (zero na linha) e ele é o melhor jogador na rota do meio dentre todos os seus amigos (zero na coluna). Note que podemos repetir esse procedimento para escolher cada um dos jogadores, atribuindo cada rota ao jogador com o mínimo de custo recursivamente.
