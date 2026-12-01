---
layout: "post"
title: "Como usar a matemática para escolher a posição de jogadores em uma partida de League of Legends"
date: "2026-11-29T18:00:00-03:00"
description: "Como transformar a escolha de rotas em um problema de otimização e resolvê-lo com o algoritmo húngaro."
categories: [matemática]
tags: [otimização, algoritmo húngaro, League of Legends]
permalink: /matematica/rotas-no-league-of-legends/
math: true
rotas_animation: true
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

Note que algumas rotas, como caçador e atirador, possuem mais de um jogador ótimo. Por exemplo, caçador é simultaneamente a melhor rota de Maria e de Caio. Vamos corrigir isso. Note também que, embora a melhor rota de ambos seja a mesma, o KDA de Caio é maior que o de Maria quando os dois jogam como caçadores. Podemos usar essa informação como critério de desempate:

1. Se as rotas de ambos os jogadores coincidirem, escolha o jogador com o maior KDA e atribua a rota a ele.
2. Vá para a linha do jogador restante e escolha a rota com o maior KDA para ele, ignorando as rotas já atribuídas.

Aplicando esse procedimento, obtemos:

{% include rotas-greedy.html %}

Ao final, temos uma configuração que define uma rota para cada jogador. Mas essa configuração é realmente a melhor? A resposta é não. Para perceber isso, basta usarmos um contra-exemplo. O KDA médio da configuração gerada por nossa estratégia é:

$$
4{,}5\ (\text{Caio}) + 4{,}3\ (\text{Luiz}) + 3{,}2\ (\text{Joao}) + 4{,}0\ (\text{Pedro}) + 2{,}5\ (\text{Maria}) = \frac{18{,}5}{5} = \mathbf{3{,}7}
$$

Note que, no exemplo anterior, quando escolhemos Caio em vez de Maria para a posição de caçador, deixamos de perceber que Caio é o melhor suporte entre os cinco jogadores. Assim, se atribuíssemos Maria à posição de caçadora, Caio ficaria livre para desempenhar a função de suporte, aumentando o KDA médio do time:

$$
3{,}8\ (\text{Caio}) + 4{,}3\ (\text{Luiz}) + 3{,}2\ (\text{Joao}) + 4{,}0\ (\text{Pedro}) + 4{,}2\ (\text{Maria}) = \frac{19{,}5}{5} = \mathbf{3{,}9}
$$

Quando selecionamos as melhores rotas comparando jogadores um a um, ficamos cegos à informação global. Ou seja, analisamos dois ou três jogadores e dizemos “dentre esses, esse cara é o melhor”, o que nos impede de perceber como atribuir essa rota para aquela pessoa afeta as escolhas restantes.

Isso mostra que o algoritmo que criamos não pode fornecer sempre a melhor solução. O que fazemos? Uma opção seria calcular o KDA para todas as combinações possíveis.

Como existem cinco rotas e cinco jogadores. Na primeira escolha de rotas, temos cinco jogadores disponíveis, depois temos quatro jogadores, depois três, e assim por diante. O número de combinações possíveis é:


$$
5 \cdot 4 \cdot 3 \cdot 2 \cdot 1 = 120 \text{ combinacoes possiveis}
$$



Bastante chato e extremamente lento para se fazer à mão. Precisamos de uma maneira mais eficiente de combinar jogadores de forma a maximizar nossa chance de vitória levando em consideração toda a informação da tabela.

## O algoritmo húngaro

Então, o que afinal de contas é o Algoritmo Húngaro? O Algoritmo Húngaro é um método de otimização combinatória que resolve um problema de atribuição de funções. Dizemos que ele é um método de otimização porque serve para maximizar ou minimizar uma função. Por exemplo, maximizar a probabilidade de vitória em um jogo ou minimizar o tempo de processamento de um programa em um computador. Por sua vez, ele é combinatório porque, para realizar a otimização, temos que combinar grupos de agentes e trabalhos.

Vamos tornar as coisas mais formais substituindo nossa tabela por uma matriz $A$. Note que essa matriz é apenas uma cópia dos valores da tabela (Maria continua sendo a primeira linha, João a segunda, e assim por diante), só estamos reescrevendo-a para trabalhar de forma mais matemática:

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

{% include rotas-negation.html %}

Podemos trabalhar com custos negativos, mas, para acompanhar as próximas etapas, vamos usar uma matriz de custos não negativos. Basta subtrair cada valor do máximo da matriz $A$. Vamos definir uma nova matriz $C$, ou matriz de custo:

{% include rotas-matrix.html scene="cost" label="Conversão de ganho para custo" formula="C_{ij}\leftarrow\max_{r,s} A_{rs}-A_{ij}" %}

**Não se perca nas operações**: o nosso objetivo é transformar uma matriz de ganho em uma matriz de custos. Estamos interessados na relação entre os KDA dos jogadores e não nos seus valores absolutos.

Após multiplicar todos os valores por $-1$ e somar o máximo da matriz original, a distância relativa entre os valores permanece conservada (Caio continua sendo o melhor suporte, Maria permanece como a segunda melhor caçadora etc.). O que fizemos foi redefinir o problema. Ou seja, o melhor na matriz $A$ é o maior valor (ou maior KDA) e o melhor na matriz $C$ é o menor valor (ou menor custo).

Então, quando minimizarmos a matriz de custo $C$, estaremos reciprocamente maximizando nossa matriz $A$ com os KDA de cada jogador.

O mínimo custo de uma linha é a melhor rota de um jogador considerado apenas localmente (ignorando os outros jogadores). Se subtrairmos esse valor mínimo de cada linha, geramos zeros que indicam os mínimos locais de cada jogador:

{% include rotas-matrix.html scene="rows" label="Redução por linhas" formula="\begin{aligned}m&\leftarrow\min_k C_{ik}\\C_{ij}&\leftarrow C_{ij}-m\end{aligned}" %}

Agora, se subtrairmos o mínimo de cada coluna, teremos zeros que indicam os mínimos locais de cada rota:

{% include rotas-matrix.html scene="columns" label="Redução por colunas" formula="\begin{aligned}m&\leftarrow\min_k C_{kj}\\C_{ij}&\leftarrow C_{ij}-m\end{aligned}" %}

Subtraímos da matriz de custo o mínimo de cada linha e de cada coluna de forma a encontrar regiões de melhor escolha considerando tanto **o melhor jogador em uma rota (coluna)** quanto **a melhor rota de cada jogador (linha)**. Isso gera automaticamente uma opção óbvia:

{% include rotas-matrix.html scene="choice" label="Pedro no meio" %}

O zero em destaque indica que o jogador da terceira linha é o melhor na segunda rota isoladamente. Não existe outro zero na linha (essa é a melhor rota do jogador) e não existe outro zero na coluna (o jogador é o melhor nessa rota). Olhando para a nossa tabela original, podemos atribuir diretamente a rota do meio (segunda coluna) ao jogador Pedro (terceira linha).

Retirando a linha de Pedro e a coluna do meio, podemos repetir esse procedimento para os jogadores restantes. Na coluna de caçador, porém, há dois zeros, um para Maria e outro para Caio. Como Maria não tem outro zero em sua linha e Caio também tem um zero na coluna de suporte, atribuímos caçador a Maria. Ao retirar sua linha e a coluna de caçador, sobra apenas suporte para Caio.

Na coluna de atirador, temos outra colisão, entre João e Luiz. João só tem esse zero em sua linha, enquanto Luiz também tem um zero no topo. Portanto, João fica como atirador e Luiz vai para o topo:

{% include rotas-assignment.html %}

Voltando aos KDA da tabela original, a média do time fica:

$$
\mathrm{KDA} = \frac{4{,}2 + 4{,}1 + 4{,}0 + 3{,}8 + 3{,}5}{5} = \frac{19{,}6}{5} = \mathbf{3{,}92}
$$

Essa configuração é a melhor possível porque cada redução subtrai a mesma constante de uma linha ou de uma coluna. Como toda atribuição válida usa cada linha e cada coluna uma vez, todas perdem a mesma quantidade no custo total. Na matriz reduzida, nenhum custo é negativo e os cinco zeros escolhidos somam zero, o menor total possível.

## Aplicações

Agora que vimos como usar isso em um caso específico (escolher a melhor rota em um jogo de League Of Legends), vamos ver como isso é usado na prática.

Primeiro, vamos formalizar o algoritmo que vimos, incluindo o caso em que faltam zeros para completar as atribuições. Os passos abaixo seguem as [notas de Harvard sobre o método húngaro](https://legacy-www.math.harvard.edu/archive/20_fall_04/lectures/Hungarian.pdf).

Para acompanhar, vamos usar uma matriz de custos com três agentes, A, B e C, e três tarefas, I, II e III. Cada entrada é o custo de atribuir uma tarefa a um agente. Queremos minimizar a soma desses custos. Neste exemplo, as reduções iniciais ainda deixam um agente sem tarefa, por isso precisamos passar pela etapa de gerar novos zeros:

{% include rotas-hungarian.html %}

Essa mesma estrutura aparece quando uma empresa precisa distribuir tarefas entre funcionários ou quando máquinas têm tempos diferentes para executar os mesmos serviços.

Uma outra aplicação interessante desse algoritmo é em modelos de rastreamento de objetos (*tracking*). Imagine que você está rastreando dois aviões em uma filmagem (ambos visualmente semelhantes) e que, para cada frame, um algoritmo detecta a posição de cada avião. O problema que surge é como associar corretamente os aviões detectados em frames consecutivos. Uma forma de solucionar isso é usar o algoritmo húngaro. Usamos critérios como a distância percorrida entre os frames para associar as posições de cada avião, criando uma trilha frame a frame.

{% include rotas-tracking.html %}

## Conclusão

O algoritmo húngaro é especialmente importante quando o número de agentes e tarefas cresce. No problema de atribuição de rotas, vimos que com cinco jogadores, existem 120 combinações possíveis, cada uma com o seu KDA. Esse número é grande, mas alguém com um pouco de esforço poderia listar todas as combinações possíveis e escolher pelo método de força bruta o melhor caso. Contudo, se quiséssemos escolher o melhor time dos dois lados, teríamos 3.628.800 atribuições possíveis para os 10 jogadores (dizemos que são 10 fatorial, existem 10 atribuições, depois temos 9, e assim por diante, o total de combinações é o produto de cada escolha). Assim, ganhamos muito com o algoritmo húngaro, porque, na força bruta, problemas de atribuição crescem muito rapidamente.

Vimos que a ideia central do algoritmo é transformar o problema até que a resposta apareça sozinha. Convertemos ganho em custo (passo desnecessário quando já começamos com uma matriz de custos) e subtraímos o mínimo de cada linha e de cada coluna. Como essas subtrações descontam o mesmo valor de qualquer atribuição válida, a melhor solução continua sendo a melhor.

Por fim, vimos algumas aplicações do algoritmo na vida real, fora dos videogames. O que se destaca nessa parte final é o quão fácil é converter um problema em outro: basta substituir jogadores por funcionários, computadores, carros etc., e rotas por tarefas, processos, rodovias etc.

## Referências

- Harvard University. [*Hungarian method for assignment problem*](https://legacy-www.math.harvard.edu/archive/20_fall_04/lectures/Hungarian.pdf). Notas de aula, Math 20, 2004.
- Bewley, A. et al. [*Simple Online and Realtime Tracking*](https://arxiv.org/abs/1602.00763). ICIP, 2016. Exemplo de rastreamento que combina o algoritmo húngaro com estimativas de movimento.
