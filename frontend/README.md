# frontend

App **Conecte os Globais** para o **AWS Amplify Gen 3**: SPA React/Vite, backend Amplify
(Postgres + Data API) para o grafo e um servidor Node (Hono) como proxy de imagens do TMDB.

## Arquitetura
| Camada | Como funciona |
|---|---|
| Grafo (persistência) | Tabelas `nodes` e `edges` no Postgres do backend Amplify (`migrations/`), migradas dos CSVs de `../neo4j/` |
| Leitura do grafo | `src/lib/backend.ts` (`createClient`) + `loadGraph()` em `src/lib/graph.ts`: paginação da Data API, 1x ao abrir o app |
| Índice em memória | `cytoscape` **headless**, montado por `loadGraph()` |
| Render | `cytoscape` (board visível) |
| Pathfinding | `cy.aStar({ directed:false })` sobre o subgrafo induzido pelos nós jogados |
| Imagens TMDB | `server/` (Hono) em `/api/v1/atores/:name` e `/api/v1/novelas/:name`; token em segredo do Amplify |

### Modelo de grafo (Postgres)
```
nodes(id, label 'Ator'|'Novela', name)                      ~ (:Ator)/(:Novela)
edges(id, source_id -> nodes, target_id -> nodes, label, personagem)   ~ [:ACTED_IN]
```
RLS ligada nas duas tabelas, com política de `select` pública (dados públicos, somente leitura;
não há grant de escrita).

## Migrations a partir dos CSVs
```bash
npm run build:migrations   # python3 scripts/build-migrations.py -> migrations/*.sql
```
Gera o schema e o seed (7.700 atores · 303 novelas · 20.658 relações; 42 linhas duplicadas do
CSV são ignoradas). Migrations já aplicadas não podem ser editadas: se os CSVs mudarem,
crie uma migration nova (`aws amplifygen3 local migration create --description "..."`).

## Rodar localmente (precisa de Docker ou Podman)
```bash
npm install
aws amplifygen3 local run        # sobe o backend local (Postgres + Data API), aplica as migrations e o vite
TMDB_API_TOKEN=... npm run dev:server   # outro terminal: proxy TMDB em :8000 (o vite encaminha /api)
npm test                          # vitest (grafo + servidor)
```

## Deploy
```bash
npm run build                                     # opcional: confere tsc + vite + servidor
printf %s "$TMDB_API_TOKEN" | aws amplifygen3 var set TMDB_API_TOKEN --secret -e preview   # uma vez por ambiente
aws amplifygen3 deploy                            # preview
aws amplifygen3 deploy -e production              # produção (também via GitHub Actions no push da main)
```
`amplify.jsonc`: o build empacota `server-dist/index.js` sob `/api` e serve `dist/` como estático.
