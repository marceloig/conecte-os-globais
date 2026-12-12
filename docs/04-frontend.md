# 04 — Frontend (React + TypeScript)

O frontend renderiza o grafo com **Cytoscape.js** e resolve toda a lógica de grafo
(sorteio, conexões, caminho mais curto) **no navegador**. O grafo é lido uma vez do
**backend Amplify** (Postgres, pela Data API) quando o app abre. As imagens vêm do
servidor Node em `/api` (proxy TMDB).

## Estrutura de Diretórios

```
frontend/
├── amplify.jsonc                   # app Amplify Gen 3: build, deploy e backend
├── .amplifyignore                  # o que o `deploy` não envia (node_modules, dist, .secrets...)
├── migrations/                     # schema + seed do grafo (gerados dos CSVs)
├── scripts/
│   └── build-migrations.py         # CSVs (../neo4j) -> migrations/*.sql
├── server/                         # API Node (Hono): proxy TMDB em /api (ver 03 - Backend)
├── src/
│   ├── App.tsx                     # Componente principal do jogo
│   ├── App.css                     # Estilos do App
│   ├── main.tsx                    # Ponto de entrada (React DOM)
│   ├── index.css                   # Estilos globais + efeito TV
│   ├── vite-env.d.ts               # Tipos do Vite + variáveis do Amplify
│   ├── components/
│   │   ├── GameBoard.tsx           # Board Cytoscape + popover de conexões
│   │   ├── ModalEndGame.tsx        # Modal de vitória
│   │   ├── ModalHowToPlay.tsx      # Modal de instruções
│   │   ├── FuzzyText.tsx           # Texto animado (Canvas)
│   │   └── TvStaticBackground.tsx  # Fundo de estática de TV
│   ├── config/
│   │   └── env.ts                  # API_BASE (base das rotas /api)
│   ├── lib/
│   │   ├── backend.ts              # Cliente do backend Amplify
│   │   ├── graph.ts                # Carga do grafo + Cytoscape headless
│   │   ├── share.ts                # Compartilhamento do resultado
│   │   └── utils.ts                # Utilitário cn() (clsx + twMerge)
│   └── tests/                      # Vitest (graph, share, utils)
├── public/
├── package.json
├── vite.config.ts                  # Vite: alias @/, define das variáveis Amplify, proxy /api
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── tsconfig.server.json            # compila server/ -> server-dist/
└── eslint.config.js
```

## Ponto de Entrada (`main.tsx`)

```tsx
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme appearance="dark">
      <App />
    </Theme>
  </StrictMode>,
)
```

## Cliente do Backend (`lib/backend.ts`)

`getBackend()` cria (uma vez) o cliente `createClient(AMPLIFY_BACKEND_URL,
AMPLIFY_BACKEND_PUBLISHABLE_KEY)` do `@aws-amplifygen3/backend-client-js`. Os dois
valores são **inlinados no build** pelo `define` do `vite.config.ts`, a partir das
variáveis que o Amplify injeta no build (e o `local run` injeta no dev server). Sem
eles, `getBackend()` lança um erro explicando como rodar.

A chave publicável é segura no navegador: concede só o papel `anon`, e a RLS das
tabelas limita o acesso a leitura.

## Camada de Grafo (`lib/graph.ts`)

### Carga

`loadGraph()` roda uma vez (chamadas repetidas reaproveitam a mesma `Promise`):

1. Conta as linhas de `nodes` e `edges` (`select('id', { count: 'exact', head: true })`).
2. Busca todas as páginas em paralelo (`.order('id').range(i*1000, i*1000+999)`), já que a
   Data API devolve no máximo 1.000 linhas por leitura.
3. `rowsToElements(nodes, edges)` converte as linhas em *elements* do Cytoscape:
   `data.id` = `name` (o jogo identifica nós pelo nome), `label` `Ator`/`Novela` →
   `type` `ator`/`novela`, e `source_id`/`target_id` resolvidos para nomes. Arestas
   órfãs são descartadas.
4. `setGraphElements()` cria o `cytoscape({ headless: true, elements })`.

`getFullGraph()` lança erro se for chamado antes da carga; `isGraphLoaded()` indica o estado.

### Consultas

| Função | Descrição |
|--------|-----------|
| `getRandomAtor()` | Sorteia um ator (sobre `nodes('[type="ator"]')`) |
| `listNovelasByAtor(name)` | Novelas vizinhas de um ator, ordenadas e únicas |
| `listAtoresByNovela(name)` | Atores vizinhos de uma novela, ordenados e únicos |
| `findFilterShortestPath(iniciais, jogados)` | Caminho mais curto entre os 2 iniciais, restrito aos nós jogados, via `cy.aStar({ directed:false })` sobre o subgrafo induzido |

Detalhes do modelo de dados em [05 - Dados do Grafo](./05-banco-de-dados.md).

## Componente Principal (`App.tsx`)

### Estado

| Estado | Tipo | Descrição |
|--------|------|-----------|
| `graphStatus` | `'loading' \| 'ready' \| 'error'` | Estado da carga do grafo (`loadGraph()` no `useEffect` inicial) |
| `result` | `ShortestPathResult \| null` | Resultado do pathfinding (nós, grau, found) |
| `openDialog` | `boolean` | Visibilidade do modal de vitória |
| `isLoadingNewGame` | `boolean` | Carregamento do novo jogo |

O botão "Novo jogo" fica em "Carregando..." enquanto o grafo carrega e mostra
"Erro ao carregar o grafo" (desabilitado) se a carga falhar.

### Função `newGame()`

1. Sorteia **localmente** dois atores distintos com `getRandomAtor()`.
2. Busca a **imagem** de cada um em `GET /api/v1/atores/{name}`.
3. Semeia o board (`boardRef.current.reset(left, right)`).

### Board e verificação

O `<GameBoard>` expõe uma API imperativa (`ref`): `reset(left, right)` semeia os 2
atores iniciais; a verificação do caminho roda **dentro** do board a cada nó
adicionado e sobe pelo callback `onWin(result)`.

## Componentes

### `GameBoard.tsx`

**Responsabilidades:**
- Monta um `cytoscape()` visível; estilos por **seletor de tipo**
  (`node[type="ator"]`/`node[type="novela"]`) para cor de borda e badge;
  a imagem TMDB entra via o seletor `node[img]` (só quando há URL).
- Ao **clicar** num nó, abre um `Popover` (Radix) com as conexões daquele nó,
  consultadas **localmente** por `listNovelasByAtor` / `listAtoresByNovela`.
- Ao **adicionar** um nó: busca a imagem em `/api/v1/atores|novelas/{name}` (nome com
  `encodeURIComponent`), insere o nó e **auto-conecta** arestas para todos os nós já no
  board que sejam vizinhos no grafo completo; reposiciona com layout `cose`.
- Dispara `findFilterShortestPath` sempre que há ≥ 3 nós.

### `ModalEndGame.tsx`

Modal de vitória. Recebe o `ShortestPathResult`, monta o texto do caminho
(`A ➔ Novela ➔ B`) e oferece o compartilhamento (`lib/share.ts`).

### `ModalHowToPlay.tsx`

Instruções do jogo (objetivo, interação, desafio do caminho mais curto).

### `FuzzyText.tsx`

Título animado via Canvas com efeito "fuzzy/glitch".

| Prop | Default | Descrição |
|------|---------|-----------|
| `baseIntensity` | `0.18` | Intensidade base |
| `hoverIntensity` | `0.5` | Intensidade no hover |
| `enableHover` | `true` | Habilita o efeito no hover |
| `fontSize` | `clamp(2rem, 8vw, 8rem)` | Tamanho da fonte |

### `TvStaticBackground.tsx`

Canvas de estática de TV (ruído cinza ~20 fps), compondo o visual CRT com os
`scanlines`/vinheta do `index.css`.

## Dependências Principais

| Pacote | Uso |
|--------|-----|
| `react` | Biblioteca UI |
| `cytoscape` | Renderização do grafo + pathfinding (`aStar`) |
| `@aws-amplifygen3/backend-client-js` | Leitura das tabelas do grafo pela Data API |
| `@radix-ui/themes` | Sistema de design (componentes UI) |
| `axios` | Cliente HTTP (imagens em `/api`) |
| `hono` + `@hono/node-server` | Servidor Node (proxy TMDB) |
| `tailwindcss` | CSS utilitário |
| `vite` | Build tool e dev server |
| `typescript` | Tipagem estática |
| `tsx` (dev) | Executa o servidor em dev com hot reload |
| `clsx` + `tailwind-merge` | Utilitário `cn()` |

## Configuração

### Vite (`vite.config.ts`)

```typescript
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  define: {
    "import.meta.env.AMPLIFY_BACKEND_URL": JSON.stringify(process.env.AMPLIFY_BACKEND_URL ?? ""),
    "import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY": JSON.stringify(process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? ""),
  },
  server: { proxy: { "/api": process.env.API_PROXY_TARGET ?? "http://localhost:8000" } },
})
```

Não fixe `server.port`: o `aws amplifygen3 local run` escolhe a porta livre (a partir de 5173).

### Scripts (`package.json`)

| Script | Ação |
|--------|------|
| `npm run build:migrations` | Gera `migrations/*.sql` a partir dos CSVs |
| `npm run dev` | Dev server Vite (use `aws amplifygen3 local run`, que injeta as variáveis do backend) |
| `npm run dev:server` | Servidor Node (proxy TMDB) em `:8000` com hot reload |
| `npm run build` | `tsc -b` + `vite build` (`dist/`) + compila `server/` (`server-dist/`) |
| `npm test` | Vitest |
| `npm run lint` | ESLint |

### Variáveis de Ambiente

| Variável | Quem define | Descrição |
|----------|-------------|-----------|
| `AMPLIFY_BACKEND_URL` | Amplify (build) / `local run` | URL do backend; inlinada no bundle |
| `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | Amplify (build) / `local run` | Chave publicável; inlinada no bundle |
| `VITE_API_ENDPOINT` | Opcional (`frontend/.env`) | Base das rotas de imagem. Vazio = mesma origem (`/api/v1/...`) |

Não coloque nada que conceda `service_role` (ou qualquer segredo) em `VITE_*` nem no `define`.
