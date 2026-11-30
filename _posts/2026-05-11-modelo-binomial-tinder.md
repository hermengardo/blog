---
layout: "post"
title: "O Modelo Binomial explica por que homens e mulheres vivem experiências tão diferentes no Tinder"
date: "2026-05-11T01:25:56+00:00"
description: "Gosto bastante de pensar nos diferentes lugares em que modelos estatísticos se aplicam."
source_url: "https://hermengardo.substack.com/p/probabilidade-de-sucesso-em-aplicativos"
math: true
---

Gosto bastante de pensar nos diferentes lugares em que modelos estatísticos se aplicam. Em geral, usamos modelos estatísticos para resolver problemas pontuais e ‘relevantes’, ao menos dado um certo contexto. Mas existem muitas outras coisas às quais prestamos pouca atenção, mas para as quais podemos usar modelos matemáticos para ganhar certa intuição.

Penso nessas coisas como problemas de brinquedo. Fenômenos que não são suficientemente relevantes para merecer análises estatísticas profissionais (ao menos não que saibamos), mas são suficientemente interessantes para que possamos brincar com nosso conhecimento.

Acredito que uma fonte desses problemas de brinquedo é o Tinder. Por exemplo, como podemos modelar a preferência de homens e mulheres em função da idade? Ou o número esperado de curtidas até o primeiro match? E assim por diante.

Um dos modelos estatísticos que se encaixa perfeitamente na proposta do aplicativo é o modelo binomial. Em estatística, chamamos de **ensaio de Bernoulli** um experimento aleatório com dois resultados possíveis: sucesso ou fracasso. Uma variável aleatória segue o **modelo binomial** quando representa o número de sucessos obtidos em n ensaios independentes de Bernoulli.

Em outras palavras, se encontramos um fenômeno no mundo que produz eventos independentes com apenas dois resultados possíveis e probabilidade constante, podemos modelar esse fenômeno como um modelo binomial. Por exemplo, tirar par em um jogo de dados é um fenômeno que pode ser modelado pelo modelo binomial: só existem duas possibilidades (ou tira par ou não tira), cada jogada é independente (sem memória) e a probabilidade é constante (sempre 3/6 ou 1/2).

Para construir um modelo binomial para o Tinder, **devemos analisar o aplicativo e identificar suas características, de forma a justificar que esses pressupostos valem**. De fato, note que em larga medida vale:

- **Para cada nova interação no aplicativo, há apenas duas possibilidades:**

  1. **Sucesso**: a interação resulta em um match.

  2. **Fracasso**: a interação não resulta em um match.

- **Cada nova interação é um evento independente**: os resultados das interações anteriores não alteram as probabilidades de sucesso ou fracasso de uma nova interação.

- **A probabilidade de sucesso p é constante para todas as interações**: isso é questionável. Mudanças no seu perfil, como alterar a foto ou a descrição, podem causar como as pessoas interagem com você e a sua probabilidade de sucesso. Além disso, podemos também considerar como o algoritmo do aplicativo influencia a sua exposição a outros perfis. Vamos assumir, no entanto, que, em curto prazo, esses efeitos não são tão presentes.

Vamos deduzir o modelo binomial partindo de um caso simples: o que ocorre em uma única interação (ou **_swipe_**, passar para a esquerda ou direita um perfil).

**Seja P(Sucesso) = p a probabilidade de sucesso e P(Fracasso) = q a probabilidade de fracasso**. Como esses são os únicos resultados relevantes em uma interação, temos:

$$
p + q = 1
$$

**Note que p e q representam probabilidades para cada um dos eventos possíveis em um _swipe_:**

- **p:** ocorreu _match_ no primeiro _swipe_ (sucesso)

- **q:** não ocorreu _match_ (fracasso)

Para a segunda tentativa, como os eventos são independentes, pela **regra do produto**, a probabilidade total será o produto entre a probabilidade da primeira tentativa e da segunda tentativa:

$$
\underbrace{(p+q)}_{\text{1ª tentativa}} \cdot \underbrace{(p+q)}_{\text{2ª tentativa}} = (p+q)^2 = p^2 + 2pq + q^2 = 1
$$

Esta expansão faz sentido pois cada termo representa um evento possível:

1. **Primeiro termo (o quadrado de p):** probabilidade de ter sucesso nas duas tentativas. Como cada tentativa é independente, a probabilidade é o produto p com ele mesmo. Note que existe apenas uma forma de ter dois sucessos em duas tentativas: (SS), o que explica o coeficiente 1 para esse termo.

2. **Segundo termo (2pq)**: probabilidade de ter exatamente um sucesso e um fracasso. Existem duas formas disso acontecer: sucesso na primeira e fracasso na segunda (SF) ou fracasso na primeira e sucesso na segunda (FS). Cada forma tem probabilidade pq = qp, portanto o total é pq + qp = 2pq.

3. **Terceiro termo (o quadrado de q)**: probabilidade de ter fracasso nas duas tentativas. Como cada tentativa é independente, a probabilidade é o produto q com ele mesmo.

Generalizando esse princípio para n tentativas:

$$
\underbrace{(p+q)}_{\text{1ª tentativa}} \cdot \underbrace{(p+q)}_{\text{2ª tentativa}} \cdots \underbrace{(p+q)}_{\text{$n$-ésima tentativa}} = (p+q)^n = p^n + \cdots + q^n = 1
$$

**Note que:**

- A probabilidade de ter n sucessos em n tentativas é sempre p elevado a n (pois existe apenas uma forma de ter sucesso em todas).

- Analogamente, a probabilidade de ter n fracassos é q elevado a n.

- As probabilidades intermediárias resultam das diferentes **combinações** de sequências possíveis, como (S, S, F, …, F), (F, S, S, …, F), (F, F, S, …, F), etc. O número de formas de obter cada combinação determina o coeficiente de cada termo.

Perceba que a forma pela qual encontramos a probabilidade foi expandindo o binômio (p + q) elevado ao número de tentativas. Para binômios de grau baixo (quadrado, cubo, etc.), costumamos usar os produtos notáveis vistos no ensino médio. Contudo, para binômios de grau mais alto, os matemáticos desenvolveram uma fórmula geral chamada **Binômio de Newton**:

$$
(p+q)^n = \sum_{k=0}^{n} \binom{n}{k} p^k q^{n-k}
$$

Onde:

- n é o número de tentativas.

- k é o número de sucessos em n tentativas.

- A combinatória conta o número de formas distintas de obter k sucessos em n tentativas.

- p elevado a k é a probabilidade de k sucessos.

- q elevado a (n - k) é probabilidade recíproca de fracassos.

Quando aplicada ao contexto da estatística e probabilidade, chamamos essa fórmula de **Distribuição Binomial** ou **Modelo Binomial de Probabilidade**. Se X representa o número de sucessos em n tentativas independentes, cada uma com probabilidade p de sucesso, dizemos que:

$$
X \sim \text{Binomial}(n, p)
$$

E a probabilidade de obter exatamente k sucessos é dada por:

$$
P(X = k) = \binom{n}{k} p^k (1-p)^{n-k} = \binom{n}{k} p^k q^{n-k}
$$

onde q = 1 - p é a probabilidade de fracasso.

**Interpretação:**

- O coeficiente binomial conta quantas sequências diferentes de k sucessos e (n-k) fracassos existem, enquanto p e q calculam a probabilidade de cada sequência específica ocorrer.

### Aplicando:

Usando informações sobre [a taxa de correspondência](https://resourcera.com/data/social/tinder-users/) para homens e mulheres no Tinder, vamos estimar as seguintes probabilidades:

$$
P(\text{Sucesso} \mid \text{Mulher}) = 10\% = 0.10
$$

$$
P(\text{Sucesso} \mid \text{Homem}) = 0{,}6\% = 0.006
$$

Com essas estimativas, para 100 tentativas, temos os seguintes modelos:

- **Para mulheres:**

  $$
  X_{\text{mulher}} \sim \text{Binomial}(n = 100,\ p = 0.10)
  $$

- **Para homens:**

$$
X_{\text{homem}} \sim \text{Binomial}(n = 100,\ p = 0.006)
$$

![]({{ '/assets/images/posts/modelo-binomial.png' | relative_url }})

### Como ler o gráfico:

- O eixo vertical indica **a probabilidade de obter exatamente k _matches/correspondências_ em 100 _swipes_**. Por exemplo:

  - **Para mulheres:** a probabilidade de obter exatamente 10 _matches_ em 100 _swipes_ é:

    $$
    P(X = 10) \approx 13\%
    $$

  - **Para homens:** a probabilidade de obter exatamente 2 _matches_ em 100 _swipes_ é P(X = 2) ou aproximadamente 10%.

- **A distribuição para homens é concentrada próxima a zero** — isto significa que a maioria dos homens tem uma experiência semelhante no aplicativo (poucos ou nenhum _match_).

- **Já a distribuição para mulheres é mais dispersa**, ou seja, a experiência varia mais: algumas conseguem poucos _matches_, outras conseguem muitos e a maioria fica em valores intermediários.

## Recomendações:

- **[Overexplaining the binomial distribution (Primer)](https://www.youtube.com/watch?v=6YzrVUVO9M0)**

- **[Binomial distributions \| Probabilities of probabilities, part 1 (3Blue1Brown)](https://www.youtube.com/watch?v=8idr1WZ1A7Q)**
