# 01 — Visão Geral do Projeto

## O que é o Conecte os Globais?

O **Conecte os Globais** é um jogo interativo inspirado no conceito dos **Seis Graus de Separação**. O jogador recebe dois atores brasileiros selecionados aleatoriamente e deve encontrar um caminho de conexão entre eles, alternando entre novelas e atores que participaram dessas novelas.

O jogo utiliza uma interface visual com **grafos interativos**, onde cada nó representa um ator ou uma novela, e as arestas representam participações.

## Conceito do Jogo

```
Ator A ──participou──▶ Novela X ◀──participou── Ator B ──participou──▶ Novela Y ◀──participou── Ator C
```

O jogador precisa construir esse caminho manualmente, escolhendo novelas e atores a cada passo, até que os dois atores iniciais estejam conectados.

## Fluxo do Jogo

1. Ao abrir o app, o grafo completo é baixado do backend (botão "Novo jogo" mostra "Carregando...")
2. O jogador clica em **"Novo jogo"**
3. Dois atores aleatórios são sorteados e exibidos como nós no grafo
4. O jogador clica em um ator para ver as novelas em que ele participou
5. Ao selecionar uma novela, ela é adicionada ao grafo como um novo nó
6. O jogador clica na novela para ver os atores que participaram dela
7. O processo se repete até que os dois atores iniciais estejam conectados
8. A cada adição de nó, o sistema verifica automaticamente se existe um caminho válido
9. Quando o caminho é encontrado, um modal de vitória é exibido com o grau de separação

## Objetivos Técnicos

- Persistir o grafo (atores, novelas e participações) no **Postgres do AWS Amplify Gen 3**, em um modelo de nós e arestas
- Resolver consultas e pathfinding **no navegador** com o **Cytoscape.js** (`aStar`), sem ida ao servidor a cada jogada
- Criar uma interface interativa com **visualização de grafos** usando Cytoscape.js
- Integrar com a **API do TMDB** para enriquecer os dados com imagens de atores e novelas
- Coletar dados reais do site **Memória Globo** usando web scraping com Scrapy
- Oferecer uma experiência de jogo fluida com verificação automática de caminhos

## Público-Alvo

Fãs de novelas brasileiras e entusiastas de jogos de trivia/conexão que queiram testar seus conhecimentos sobre o elenco das novelas da Globo.

## Stack Tecnológica

| Camada | Tecnologias |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Cytoscape.js, Radix UI, Tailwind CSS |
| **Banco do grafo** | Postgres do backend AWS Amplify Gen 3, lido pela Data API (`@aws-amplifygen3/backend-client-js`) |
| **Servidor** | Node.js + Hono (`frontend/server/`), proxy de imagens TMDB em `/api` |
| **Web Scraping** | Scrapy |
| **API Externa** | TMDB (imagens de atores e novelas) |
| **Deploy** | AWS Amplify Gen 3, GitHub Actions |

## Testes

Todos os testes ficam no projeto `frontend/` e rodam com **Vitest**.

- **Framework:** Vitest + React Testing Library (jsdom) para o navegador; ambiente `node` para o servidor
- **Total:** 75 testes

| Arquivo | Cobertura |
|---|---|
| `src/tests/lib/graph.test.ts` | Camada de grafo (Cytoscape headless): random, conexões, caminho mais curto filtrado, caso sem caminho, conversão das linhas `nodes`/`edges` do banco |
| `src/tests/lib/share.test.ts` | Geração do texto de resultado e Web Share API |
| `src/tests/lib/defaultImages.test.ts` | Imagens padrão (SVG válido, tamanho), `imageOrDefault`, `nodeData`, `watchImage` (erro, timeout) |
| `src/tests/lib/viewport.test.ts` | `fitCapped()`: limite de zoom ao enquadrar o tabuleiro |
| `src/tests/lib/utils.test.ts` | Utilitário `cn()` — merge, dedup, condicionais |
| `src/tests/components/*.test.tsx` | `TvSet` (estados do sinal, OSD, tarja), `VideoShowLogo`, `VsButton`, `ModalEndGame` |
| `server/app.test.ts` | Rotas `/api/v1` (health, atores, novelas), cache, erros do TMDB, validação de entrada |

Os testes não fazem chamadas reais: o `fetch` do TMDB é injetado como mock e o grafo é montado em memória com `setGraphElements()`.

**Como executar:**

```bash
cd frontend
npm run test              # todos
npm run test:watch        # modo watch
npm run test:coverage     # cobertura
npx vitest --run server/app.test.ts
```

O mesmo `npm test` roda no GitHub Actions antes de cada deploy (ver [08 - Deploy](./08-deploy-infraestrutura.md)).
