# 03 — Backend

O backend tem duas partes, ambas publicadas pelo mesmo app do AWS Amplify Gen 3:

| Parte | Onde está | O que faz |
|---|---|---|
| **Backend Amplify** | `frontend/amplify.jsonc` (`"backend": {}`) + `frontend/migrations/` | Postgres gerenciado com o grafo (`nodes`, `edges`) e a Data API (PostgREST) que o navegador lê |
| **Servidor Node** | `frontend/server/` | API Hono em `/api/v1`: proxy de imagens do TMDB |

> A antiga API FastAPI (`backend/`) foi removida. Suas rotas de imagem foram portadas
> para o servidor Node com as mesmas URLs e o mesmo formato de resposta.

## Backend Amplify (Postgres + Data API)

- **Schema**: definido só por migrations em `frontend/migrations/` (ver
  [05 - Dados do Grafo](./05-banco-de-dados.md)). `aws amplifygen3 local run` aplica as
  pendentes na stack local; `aws amplifygen3 deploy` aplica no ambiente de destino.
- **Acesso**: o navegador usa a **chave publicável** (`AMPLIFY_BACKEND_PUBLISHABLE_KEY`),
  que só concede o papel `anon`. As duas tabelas têm RLS ligada, política de `select`
  para `anon`/`authenticated` e **nenhum** grant de escrita: uma escrita anônima responde
  `401` (`42501 permission denied`).
- **Endpoint**: `AMPLIFY_BACKEND_URL`, injetado pelo Amplify em cada build e no
  `local run` (local: `http://localhost:3001`). Produção:
  `https://conecte-os-globais.backend.amplify.app`.
- **Limite de leitura**: a Data API devolve no máximo 1.000 linhas por requisição; o
  frontend pagina com `range()` (ver [04 - Frontend](./04-frontend.md)).
- **Autenticação de usuários**: não é usada pelo jogo. O bloco `backend.auth` não está
  configurado, então valem os padrões do Amplify.

## Servidor Node (`frontend/server/`)

### Estrutura

```
frontend/server/
├── index.ts      # entrypoint: serve(createApp()) em HOST/PORT
├── app.ts        # rotas Hono, cache, validação e erros
├── tmdb.ts       # cliente TMDB
└── app.test.ts   # testes (Vitest, ambiente node)
```

O TypeScript é compilado para `server-dist/` por `tsc -p tsconfig.server.json` (parte de
`npm run build`). No deploy, o `@aws-amplifygen3/adapter-nodejs` empacota
`server-dist/index.js` e roteia `/api` para ele; o resto vem de `dist/`.

### Rotas

| Método | Rota | Resposta |
|---|---|---|
| `GET` | `/api/v1/health` | `{ "status": "healthy", "message": "API is running successfully" }` |
| `GET` | `/api/v1/atores/:name` | `{ id, name, img }`: foto de perfil do primeiro resultado de `/search/person` |
| `GET` | `/api/v1/novelas/:name` | `{ id, name, img }`: poster da primeira série com `origin_country[0] === "BR"` em `/search/tv` |

Detalhes e códigos de erro em [07 - API Reference](./07-api-reference.md).

### Cliente TMDB (`tmdb.ts`)

- Base `https://api.themoviedb.org/3`, `language=pt-BR`, header `Authorization: Bearer <TMDB_API_TOKEN>`.
- Timeout de 30 s (`AbortSignal.timeout`).
- Erros viram `TMDBError` com status HTTP: `401` (token inválido), `404`, `504` (timeout),
  `502` (outro erro do TMDB ou falha de rede), `500` (token ausente).
- Imagens no tamanho `w185` (`IMAGE_SIZE` em `tmdb.ts`), não no original: o nó do tabuleiro
  tem 72 px e precisa de ~190 px numa tela 2× com o zoom de enquadramento. Cada imagem cai
  de 70–550 KB para 16–25 KB. Perfis só têm `w45`, `w185`, `h632` e `original`.
- Sem imagem no TMDB, `img` é `""` (o FastAPI antigo devolvia a URL com `None`).
- `fetch` é injetável (`new TMDBClient({ fetchImpl })`), o que permite testar sem rede.

### Cache e validação (`app.ts`)

- Cache em memória por instância, chave `ator:<nome>` / `novela:<nome>`, TTL de 1 hora e
  no máximo 5.000 entradas (descarta a mais antiga).
- Nome vazio ou com mais de 200 caracteres responde `400`.

### Configuração

| Variável | Onde | Descrição |
|---|---|---|
| `TMDB_API_TOKEN` | Segredo do Amplify por ambiente (`aws amplifygen3 var set TMDB_API_TOKEN --secret -e <env>`); em dev, variável do shell | Token Bearer (v4) do TMDB |
| `HOST` / `PORT` | Definidas pelo Amplify em runtime | Endereço de escuta. Em dev: `127.0.0.1:8000` |

### Executar localmente

```bash
cd frontend
TMDB_API_TOKEN=... npm run dev:server   # tsx watch server/index.ts → http://127.0.0.1:8000
```

O Vite encaminha `/api` para esse endereço (`server.proxy` em `vite.config.ts`;
`API_PROXY_TARGET` troca o destino).

### Testes

```bash
cd frontend
npx vitest --run server/app.test.ts
```
