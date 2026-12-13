# Conecte os Globais

Um jogo interativo que desafia os jogadores a conectar dois atores através de suas participações em novelas, utilizando visualização de grafos interativa.

## 🎯 Sobre o Projeto

O "Conecte os Globais" é inspirado no conceito dos "Seis Graus de Separação", onde os jogadores devem encontrar conexões entre atores através das novelas que participaram. O jogo utiliza uma interface visual com grafos interativos, permitindo que o usuário construa o caminho entre dois atores selecionados aleatoriamente.

## 🏗 Arquitetura
Hospedado no **AWS Amplify Gen 3**. O grafo de atores, novelas e relações fica no
**Postgres do backend Amplify** (tabelas `nodes` e `edges`, migradas dos CSVs do Neo4j) e é
lido pela Data API. O navegador baixa o grafo uma vez, monta um **Cytoscape.js** headless e
faz consultas e pathfinding localmente. Um servidor Node (Hono) em `/api` faz proxy das
imagens do **TMDB**, mantendo o token em segredo.
```
Navegador (React + Vite + Cytoscape.js)
   │  Data API (chave publicável, RLS somente leitura) ──► Backend Amplify: Postgres (nodes, edges)
   │  /api/v1/atores|novelas/{name} (imagens)          ──► Servidor Node (Hono) ──► TMDB
```
- **Produção:** https://conecte-os-globais.amplify.app
- **Preview:** https://<id-do-preview>--conecte-os-globais.amplify.app

Documentação técnica completa em [`docs/`](./docs/README.md).
## 🚀 Tecnologias Utilizadas

### Frontend
- **React 19** + **TypeScript** + **Vite**
- **Cytoscape.js** — renderização do grafo **e** motor de pathfinding (`aStar`) no próprio navegador
- **Radix UI** + **Tailwind CSS** — interface
- **Axios** — HTTP, apenas para buscar imagens no proxy TMDB
- **@aws-amplifygen3/backend-client-js** — leitura do grafo na Data API

### Backend (AWS Amplify Gen 3)
- **Postgres + Data API** do Amplify Gen 3 — grafo em `nodes`/`edges` (`frontend/migrations/`)
- **Node.js + Hono** (`frontend/server/`) — proxy de imagens do TMDB
## 📁 Estrutura do Projeto

```
conecte-os-globais/
├── frontend/                      # app Amplify Gen 3
│   ├── amplify.jsonc              # build, deploy e backend do Amplify
│   ├── migrations/                # schema + seed do grafo (Postgres)
│   ├── scripts/
│   │   └── build-migrations.py    # CSVs -> migrations/*.sql
│   ├── server/                    # API Node (Hono): proxy de imagens TMDB em /api
│   │   ├── app.ts
│   │   ├── tmdb.ts
│   │   └── index.ts
│   ├── src/
│   │   ├── components/            # GameBoard, modais, efeitos
│   │   ├── config/env.ts
│   │   ├── lib/
│   │   │   ├── backend.ts         # cliente do backend Amplify
│   │   │   ├── graph.ts           # carga do grafo + Cytoscape headless
│   │   │   └── share.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── neo4j/                         # CSVs: FONTE do dataset do grafo
    ├── atores_nodes.csv
    ├── novelas_nodes.csv
    └── relationships.csv
```

## 🛠️ Como Executar

### Pré-requisitos
- **Node.js 22.12+** e npm
- **AWS CLI v2** recente (com `aws amplifygen3`)
- **Docker** ou **Podman** (stack local do backend)
- **TMDB_API_TOKEN** (para as imagens)
- Python 3.10+ só para regenerar as migrations a partir dos CSVs
### Desenvolvimento Local
```bash
cd frontend
npm install
aws amplifygen3 local run                  # backend local (Postgres + Data API) + Vite em :5173
TMDB_API_TOKEN=... npm run dev:server      # outro terminal: proxy TMDB em :8000
npm test
```
Com Podman, antes: `export DOCKER_HOST=unix://$(podman machine inspect --format '{{.ConnectionInfo.PodmanSocket.Path}}')`.
Detalhes em [docs/09-guia-desenvolvimento.md](./docs/09-guia-desenvolvimento.md).
### Deploy
Push na `main` roda os testes e publica em produção pelo GitHub Actions
(`.github/workflows/main.yml`). Manualmente:
```bash
cd frontend
printf %s "$TMDB_API_TOKEN" | aws amplifygen3 var set TMDB_API_TOKEN --secret -e preview   # uma vez por ambiente
aws amplifygen3 deploy                     # preview
aws amplifygen3 deploy -e production       # produção
```
Detalhes em [docs/08-deploy-infraestrutura.md](./docs/08-deploy-infraestrutura.md).
## 🎮 Como Jogar

1. **Iniciar Jogo**: Clique em "Novo jogo" para sortear dois atores (os mais populares no TMDB têm mais chance).
2. **Adicionar Conexões**: Clique num nó para ver suas novelas/atores e adicione os que conectam o caminho.
3. **Completar Caminho**: Continue adicionando nós até conectar os dois atores iniciais.
4. **Verificar Resultado**: O caminho é verificado automaticamente a cada nó adicionado (no navegador).
5. **Vitória**: Um modal aparece quando a conexão é encontrada, com o grau de separação e opção de compartilhar.

## 📡 API Endpoints

Servidor Node em `/api` (imagens do TMDB); o grafo é lido direto da Data API do backend Amplify
([referência](./docs/07-api-reference.md)):

- `GET /api/v1/atores/{name}` — imagem (perfil) de um ator
- `GET /api/v1/novelas/{name}` — imagem (poster) de uma novela
- `GET /api/v1/health` — status da API

## 🗄 Dados do Grafo
Os 3 CSVs em `neo4j/` (`atores_nodes.csv`, `novelas_nodes.csv`, `relationships.csv`) foram
convertidos em migrations SQL (`frontend/migrations/`) que criam e populam o grafo no Postgres
do Amplify (**7.700 atores · 303 novelas · 20.658 relações**):
- `nodes(id, label 'Ator'|'Novela', name)`
- `edges(id, source_id, target_id, label 'ACTED_IN', personagem)`
```bash
cd frontend
npm run build:migrations   # python3 scripts/build-migrations.py
```
> A pasta `neo4j/` mantém só os **CSVs de origem**; não há banco Neo4j em uso.
## 🔧 Configuração

### Variáveis de Ambiente
- `TMDB_API_TOKEN` — segredo do servidor (`aws amplifygen3 var set TMDB_API_TOKEN --secret -e <env>`, valor pelo stdin; em dev, variável do shell)
- `AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY` — injetadas pelo Amplify no build
- `VITE_API_ENDPOINT` — opcional; vazio = mesma origem (`/api`)
## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.

## 🎯 Funcionalidades Futuras

- [ ] Sistema de pontuação baseado no número de conexões
- [ ] Modo multiplayer
- [ ] Diferentes categorias (filmes, séries, etc.)
- [ ] Sistema de dicas
- [ ] Histórico de jogadas
- [ ] Interface mobile otimizada

---

**🎭 Conecte os Globais** — Descubra as conexões do mundo artístico!
