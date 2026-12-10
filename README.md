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
Detalhes em [`frontend/README.md`](./frontend/README.md). A pasta `backend/` (FastAPI) é a
versão anterior do proxy TMDB e foi substituída por `frontend/server/`.
## 🚀 Tecnologias Utilizadas

### Frontend
- **React 19** + **TypeScript** + **Vite**
- **Cytoscape.js** — renderização do grafo **e** motor de pathfinding (`aStar`/`bfs`) no próprio navegador
- **Radix UI** + **Tailwind CSS** — interface
- **Axios** — HTTP, apenas para buscar imagens no proxy TMDB
- **@aws-amplifygen3/backend-client-js** — leitura do grafo na Data API

### Backend (AWS Amplify Gen 3)
- **Postgres + Data API** do Amplify Gen 3 — grafo em `nodes`/`edges` (`frontend/migrations/`)
- **Node.js + Hono** (`frontend/server/`) — proxy de imagens do TMDB
## 📁 Estrutura do Projeto

```
conecte-os-globais/
├── frontend/
│   ├── scripts/
│   │   └── build-migrations.py  # CSVs -> migrations/*.sql
│   ├── src/
│   │   ├── components/
│   │   │   ├── GameBoard.tsx      # Board Cytoscape + popover de conexões
│   │   │   ├── ModalEndGame.tsx   # Modal de vitória
│   │   │   ├── ModalHowToPlay.tsx # Instruções
│   │   │   ├── FuzzyText.tsx      # Título com efeito CRT
│   │   │   └── TvStaticBackground.tsx
│   │   ├── config/
│   │   │   └── env.ts            # Configurações de ambiente
│   │   ├── data/
│   │   │   └── (removido: o grafo vem do backend Amplify)
│   │   ├── lib/
│   │   │   ├── graph.ts          # Camada de grafo (Cytoscape headless)
│   │   │   └── share.ts          # Compartilhamento do resultado
│   │   ├── App.tsx               # Componente principal
│   │   └── main.tsx              # Ponto de entrada
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── service.py        # Integração TMDB
│   │   │   └── v1/
│   │   │       ├── endpoints.py  # Rotas (só-TMDB) + health
│   │   │       └── api.py        # Configuração das rotas
│   │   ├── core/
│   │   │   └── config.py         # Configurações do backend
│   │   ├── models.py             # Modelos Pydantic
│   │   └── main.py               # Aplicação FastAPI
│   ├── tests/                    # Testes automatizados
│   ├── requirements.txt
│   └── docker-compose.yml
└── neo4j/                        # CSVs: FONTE do dataset do grafo
    ├── atores_nodes.csv
    ├── novelas_nodes.csv
    └── relationships.csv
```

## 🛠️ Como Executar

### Pré-requisitos

- **Node.js 20+** e npm/yarn
- **Python 3.11+** e pip
- **TMDB_API_TOKEN** (para as imagens)

### Desenvolvimento Local
Veja [`frontend/README.md`](./frontend/README.md): `aws amplifygen3 local run` (Docker) sobe o
backend local e o frontend; `npm run dev:server` sobe o proxy TMDB.
### Deploy
```bash
cd frontend
aws amplifygen3 var set TMDB_API_TOKEN <token> --secret
aws amplifygen3 deploy            # ambiente preview
```
## 🎮 Como Jogar

1. **Iniciar Jogo**: Clique em "Novo jogo" para sortear dois atores aleatórios.
2. **Adicionar Conexões**: Clique num nó para ver suas novelas/atores e adicione os que conectam o caminho.
3. **Completar Caminho**: Continue adicionando nós até conectar os dois atores iniciais.
4. **Verificar Resultado**: O caminho é verificado automaticamente a cada nó adicionado (no navegador).
5. **Vitória**: Um modal aparece quando a conexão é encontrada, com o grau de separação e opção de compartilhar.

## 📡 API Endpoints

Backend **só-TMDB** (imagens):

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
- `TMDB_API_TOKEN` — segredo do servidor (`aws amplifygen3 var set TMDB_API_TOKEN <token> --secret`; em dev, variável do shell)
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
