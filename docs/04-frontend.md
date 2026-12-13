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
│   ├── main.tsx                    # Ponto de entrada (React DOM + Radix Theme)
│   ├── index.css                   # Tema Vídeo Show: paleta, TV, CRT, botões, modais
│   ├── vite-env.d.ts               # Tipos do Vite + variáveis do Amplify
│   ├── components/
│   │   ├── GameBoard.tsx           # Board Cytoscape + popover de conexões
│   │   ├── ModalEndGame.tsx        # Modal de vitória
│   │   ├── ModalHowToPlay.tsx      # Modal de instruções
│   │   ├── TvSet.tsx               # TV 16:9, tela com efeitos analógicos, OSD, barras de cor
│   │   ├── tvSignal.ts             # Estados do sinal (idle/loading/error/tuning/live)
│   │   ├── TvStaticBackground.tsx  # Chuvisco (Canvas)
│   │   ├── VideoShowLogo.tsx       # Logo no estilo Vídeo Show
│   │   └── VsButton.tsx            # Botão do tema
│   ├── config/
│   │   └── env.ts                  # API_BASE (base das rotas /api)
│   ├── lib/
│   │   ├── backend.ts              # Cliente do backend Amplify
│   │   ├── graph.ts                # Carga do grafo + Cytoscape headless
│   │   ├── viewport.ts             # fitCapped(): enquadra o tabuleiro com zoom máximo
│   │   ├── defaultImages.ts        # imagens padrão (SVG) de artista e novela
│   │   ├── boardNode.ts            # nodeData(): dados de um nó do tabuleiro
│   │   ├── share.ts                # Compartilhamento do resultado
│   │   └── utils.ts                # Utilitário cn() (clsx + twMerge)
│   └── tests/                      # Vitest (lib/ e components/)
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
| `getRandomAtor()` | Sorteia um ator com peso `popularity²` (piso 0,1 para quem não tem nota), em `DRAW_EXPONENT` e `MIN_DRAW_POPULARITY` |
| `listNovelasByAtor(name)` | Novelas vizinhas de um ator, únicas, da mais popular à menos popular |
| `listAtoresByNovela(name)` | Atores vizinhos de uma novela, únicos, do mais popular ao menos popular |

As listas desempatam pelo número de vizinhos no grafo e depois pelo nome; quem não tem
nota do TMDB vai para o fim. Com o peso ao quadrado, os 200 artistas mais populares saem
em cerca de 30% dos sorteios (seriam 2,6% num sorteio uniforme).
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

1. Sorteia **localmente** dois atores distintos com `getRandomAtor()`, que favorece os mais populares.
2. Busca a **imagem** de cada um em `GET /api/v1/atores/{name}`.
3. Semeia o board (`boardRef.current.reset(left, right)`).

### Board e verificação

O `<GameBoard>` expõe uma API imperativa (`ref`): `reset(left, right)` semeia os 2
atores iniciais; a verificação do caminho roda **dentro** do board a cada nó
adicionado e sobe pelo callback `onWin(result)`.

## Visual (tema Vídeo Show + TV analógica)

A página é uma TV de tela plana 16:9 passando um sinal analógico, com as cores do Vídeo
Show (TV Globo, 1983–2019). O cabeçalho tem o logo e os botões; a TV ocupa o resto da
janela. As cores vêm do logo do programa e ficam em variáveis CSS em `index.css`:

| Variável | Cor | Uso |
|---|---|---|
| `--vs-purple` `--vs-lilac` `--vs-pink` `--vs-orange` `--vs-mustard` `--vs-green` `--vs-teal` `--vs-sky` | `#6e65be` `#a572db` `#e24072` `#f3753a` `#d59d46` `#a1c16b` `#3794b5` `#4fbde0` | Barras largas do fundo e das barras de cor |
| `--vs-s1` … `--vs-s8` | `#bf60a4` `#e7689f` `#ee8d25` `#f3d539` `#c1d542` `#72c365` `#3997b0` `#51c3dd` | Listras do logo (`--vs-stripes`): logo, faixa do gabinete, topo dos modais |
| `--vs-pink-deep` / `--vs-teal-deep` | `#c22d5d` / `#24718d` | Artista / novela com texto branco (botões, chips, rótulos) |

Fontes (Google Fonts, em `index.html`): **Bungee** (títulos e botões), **VT323** (OSD de
TV) e **Inter** (texto).

O `GameBoard` repete a paleta numa constante `COLORS`, porque o Cytoscape não lê variáveis
CSS: artista em rosa (círculo), novela em azul (quadrado arredondado), ligação em amarelo
e caminho vencedor em verde.

### Estados da TV (`tvSignal.ts`)

| Sinal | Quando | Tela |
|---|---|---|
| `loading` | Grafo carregando | Barras de cor + "SINTONIZANDO..." |
| `idle` | Grafo pronto, sem jogo | Barras de cor + "SEM SINAL" |
| `tuning` | ~450 ms depois de "Novo jogo" | Chuvisco forte, tela pula (troca de canal) |
| `live` | Jogo em andamento | Tabuleiro, OSD "AO VIVO", tarja "HOJE: A × B" |
| `error` | Grafo não carregou | "FORA DO AR" |

O canal no OSD (`CH 04`) avança a cada novo jogo, e o LED da moldura fica verde com o
jogo no ar. Efeitos de sinal analógico, todos em CSS e decorativos: tela liga com a linha
branca, linhas de varredura com máscara RGB, faixa que rola, vinheta, reflexo e cintilação.
Com `prefers-reduced-motion`, as animações e o chuvisco param.

**Tamanho da tela:** `.tv__stage` é um container de tamanho (`container-type: size`) e a
moldura usa `width: min(100cqw, 100cqh * 16 / 9)` com `aspect-ratio: 16 / 9`, ou seja, o
maior 16:9 que cabe. Em 1440×900 a tela tem 1311×717 px. No celular em pé (até 820 px,
`orientation: portrait`), a tela ocupa todo o espaço, o pé some, os botões ficam embaixo
do logo e os dois artistas iniciais ficam um em cima do outro.

**Zoom do tabuleiro:** ao enquadrar os nós, `fitCapped()` (`src/lib/viewport.ts`) limita o
zoom a 1,3, para dois nós numa tela grande não virarem círculos gigantes.

## Componentes

### `TvSet.tsx`

TV de tela plana: moldura fina com marca e LED, pé central, tela com o conteúdo (o
tabuleiro), OSD, barras de cor (`idle`/`loading`), "fora do ar" (`error`) e tarja inferior
(`live`). Os botões ficam no cabeçalho do `App`.

### `GameBoard.tsx`

**Responsabilidades:**
- Monta um `cytoscape()` visível; estilos por **seletor de tipo**
  (`node[type="ator"]`/`node[type="novela"]`); a imagem TMDB entra via o seletor
  `node[img]` (só quando há URL).
- Ao **clicar** num nó, abre um `Popover` (Radix, classe `vs-card vs-popover`) com as
  conexões daquele nó, consultadas **localmente** por `listNovelasByAtor` /
  `listAtoresByNovela`, com filtro e botão "+" por item.
- Ao **adicionar** um nó: busca a imagem em `/api/v1/atores|novelas/{name}`, insere o nó e
  **auto-conecta** arestas para todos os nós já no board que sejam vizinhos no grafo
  completo; reposiciona com layout `cose`.
- Dispara `findFilterShortestPath` sempre que há ≥ 3 nós e destaca o caminho vencedor.

### Imagens padrão (`lib/defaultImages.ts`)

Quando o TMDB não tem foto ou pôster, a busca em `/api/v1` falha, ou a imagem não carrega
(erro ou mais de 15 s), o nó recebe uma imagem padrão:

| Tipo | Imagem |
|---|---|
| Artista | Estrela branca sobre as listras do tema (as "estrelas da Globo") |
| Novela | TV com as barras de cor, a novela "no ar" |

São SVGs embutidos como data URI, sem arquivo extra. `nodeData()` (`lib/boardNode.ts`)
sempre preenche `img` com `imageOrDefault()`, e `watchImage()` troca pela padrão uma URL
do TMDB que não carregue. O tabuleiro e essa conferência baixam as imagens no mesmo modo,
sem CORS (`IMAGE_CROSSORIGIN = "null"`, usado em `background-image-crossorigin`): com modos
diferentes o navegador bloqueia a foto do tabuleiro e o nó fica vazio. O SVG declara `width`/`height`: sem isso o navegador o trata como
300×150 e o Cytoscape corta a imagem fora do centro. Desenho próprio; a estrela usa o
traçado do ícone `star` do Lucide (ISC). Logos e marcas da Globo não são usados.

### `ModalEndGame.tsx`

Modal de vitória: caminho em chips (rosa = artista, azul = novela), grau de separação no
estilo OSD e compartilhamento (`lib/share.ts`).

### `ModalHowToPlay.tsx`

Instruções do jogo e legenda das cores.

### `VideoShowLogo.tsx`

"CONECTE OS / GL▮BAIS": o "O" vira o bloco de listras, como o "OO" do logo do Vídeo Show.
É um desenho próprio, não o logo da Globo.

### `VsButton.tsx`

Botão com relevo de painel de TV. Props: `tone` (`pink`, `teal`, `ghost`), `size`
(`md`, `sm`) e `loading` (spinner + desabilitado + `aria-busy`).

### `TvStaticBackground.tsx`

Canvas de chuvisco (~20 fps). A opacidade vem do estado do sinal (`STATIC_OPACITY`).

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
