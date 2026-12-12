# 02 — Arquitetura do Sistema

O app inteiro é um único app do **AWS Amplify Gen 3** (`conecte-os-globais`), definido em
`frontend/amplify.jsonc`. Ele tem três partes:

- **Site estático** (React + Vite, pasta `dist/`), servido pela CDN do Amplify.
- **Servidor Node** (Hono, `frontend/server/`), que atende `/api/*` e faz proxy de imagens do TMDB.
- **Backend Amplify** (Postgres gerenciado + Data API), que guarda o grafo nas tabelas `nodes` e `edges`.

## Diagrama de Arquitetura

```
┌────────────────────────────────────────────────────────────────────┐
│                NAVEGADOR (React + Vite + Cytoscape.js)              │
│                                                                    │
│  App.tsx ── GameBoard (Cytoscape visível) ── ModalEndGame          │
│     │                 │                                            │
│     │       ┌─────────▼──────────────────────────────┐             │
│     │       │ lib/graph.ts                            │             │
│     │       │ loadGraph() → Cytoscape HEADLESS        │             │
│     │       │ getRandomAtor / listNovelasByAtor /     │             │
│     │       │ listAtoresByNovela / aStar (caminho)    │             │
│     │       └─────────┬──────────────────────────────┘             │
│     │                 │ lib/backend.ts (createClient)              │
└─────┼─────────────────┼────────────────────────────────────────────┘
      │                 │
      │ /api/v1/...     │ Data API (/rest), chave publicável (anon)
      │ (mesma origem)  │
      ▼                 ▼
┌──────────────────────────┐   ┌──────────────────────────────────────┐
│ SERVIDOR NODE (Hono)     │   │ BACKEND AMPLIFY GEN 3                 │
│ <app>.amplify.app/api    │   │ <app>.backend.amplify.app             │
│                          │   │                                      │
│ GET /api/v1/health       │   │ Postgres: public.nodes, public.edges │
│ GET /api/v1/atores/:name │   │ RLS: leitura pública, sem escrita    │
│ GET /api/v1/novelas/:name│   │ Migrations: frontend/migrations/     │
└────────────┬─────────────┘   └──────────────────────────────────────┘
             │ Bearer TMDB_API_TOKEN (segredo do Amplify)
             ▼
┌──────────────────────────┐
│ TMDB API                 │
│ api.themoviedb.org       │
└──────────────────────────┘
```

## Componentes Principais

### Frontend

| Componente | Responsabilidade |
|------------|-----------------|
| `App.tsx` | Estado do jogo; chama `loadGraph()` ao montar e libera "Novo jogo" quando o grafo carrega |
| `components/GameBoard.tsx` | Board Cytoscape visível; popover de conexões; auto-conexão de arestas; dispara a verificação de caminho |
| `lib/backend.ts` | Cliente do backend Amplify (`createClient(url, chavePublicável)`) |
| `lib/graph.ts` | Lê `nodes`/`edges` pela Data API (paginado), monta o Cytoscape **headless** e expõe as consultas de grafo |
| `components/ModalEndGame.tsx` | Modal de vitória (grau de separação + compartilhamento) |
| `components/ModalHowToPlay.tsx` | Instruções de como jogar |
| `components/TvSet.tsx` | TV de tela plana 16:9 com sinal analógico (OSD, barras de cor, tarja), tema Vídeo Show |
| `components/VideoShowLogo.tsx` | Logo no estilo Vídeo Show |
| `components/TvStaticBackground.tsx` | Chuvisco da tela |
| `lib/share.ts` | Geração do texto de resultado e Web Share API |

### Servidor Node (`frontend/server/`)

| Módulo | Responsabilidade |
|--------|-----------------|
| `index.ts` | Entrypoint: escuta em `HOST`/`PORT` (exigência do `adapter-nodejs`) |
| `app.ts` | Rotas Hono em `/api/v1`, validação de entrada, cache em memória das imagens, mapeamento de erros |
| `tmdb.ts` | Cliente do TMDB (`/search/person`, `/search/tv`), timeout e erros tipados |

### Dados

| Componente | Responsabilidade |
|------------|-----------------|
| `public.nodes` / `public.edges` | Grafo no Postgres do backend Amplify |
| `frontend/migrations/*.sql` | Schema, RLS, grants e seed do grafo |
| `frontend/scripts/build-migrations.py` | Gera as migrations a partir dos CSVs |
| CSVs (`neo4j/`) | **Fonte** do dataset (nome histórico da pasta) |
| TMDB API | Imagens de perfil de atores e posters de novelas |
| Scrapy Spider | Coleta dados de elenco do site Memória Globo |

## Fluxo de Dados

### Abertura do app

```
Navegador (lib/graph.ts)                         Backend Amplify (Data API)
   │                                                   │
   │── HEAD /rest/nodes, /rest/edges (count=exact) ──▶ │
   │◀── 8.003 nós, 20.658 arestas ─────────────────────│
   │── GET /rest/nodes?order=id  (páginas de 1.000) ─▶ │   (em paralelo)
   │── GET /rest/edges?order=id  (páginas de 1.000) ─▶ │
   │◀── linhas ────────────────────────────────────────│
   │
   │ rowsToElements() → cytoscape({ headless: true })
```

### Início de jogo

```
Navegador                              Servidor Node                 TMDB
   │ getRandomAtor() x2 (local)            │                          │
   │── GET /api/v1/atores/{nome} ────────▶ │── /search/person ──────▶ │
   │                                       │◀── { profile_path } ─────│
   │◀── { id, name, img } ─────────────────│                          │
```

### Adição de nó e verificação de caminho

```
Navegador (100% local para o grafo)
   │ listNovelasByAtor(nome) / listAtoresByNovela(nome)   ← Cytoscape headless
   │ findFilterShortestPath(iniciais, jogados)            ← aStar no subgrafo induzido
   │
   │── GET /api/v1/atores|novelas/{nome} ─▶ servidor (apenas a imagem do novo nó)
```

## Decisões de Arquitetura

1. **Grafo persistido no Postgres do Amplify, em nós e arestas**: as tabelas
   `nodes(id, label, name)` e `edges(source_id, target_id, label, personagem)`
   reproduzem o modelo de grafo de propriedades do Neo4j (`~id`, `~label`, `~from`,
   `~to`). Os dados são versionados como migrations, então todo ambiente (local,
   `preview`, `production`) nasce com o mesmo grafo.
2. **Travessia no navegador**: o grafo inteiro tem ~8 mil nós e ~20 mil arestas.
   Baixá-lo uma vez e montar um Cytoscape headless dá consultas instantâneas e
   `aStar` nativo, sem uma ida ao servidor a cada jogada e sem funções SQL recursivas.
3. **Leitura direta pela Data API, protegida por RLS**: o navegador usa a chave
   publicável (papel `anon`). As tabelas só têm `grant select` e política de leitura;
   escrita anônima é recusada.
4. **Pathfinding por subgrafo induzido**: o caminho mais curto restrito aos nós
   jogados é calculado montando um subgrafo só com esses nós e rodando `aStar`
   não-dirigido; qualquer caminho encontrado já respeita a restrição.
5. **Proxy TMDB no servidor Node**: o `TMDB_API_TOKEN` não pode ir para o navegador.
   Ele fica como segredo do Amplify e só o servidor o lê. Como o servidor responde na
   mesma origem do site (`/api`), não há configuração de CORS.
6. **Um app Amplify só**: site, servidor e banco são publicados juntos por
   `aws amplifygen3 deploy`, que também aplica as migrations pendentes.
