# 07 — API Reference

O app expõe duas interfaces HTTP:

- **`/api/v1`**: servidor Node (Hono) na mesma origem do site. Imagens do TMDB e health check.
- **Data API do backend Amplify** (`/rest`): leitura das tabelas do grafo (`nodes`, `edges`).

As consultas de jogo (ator aleatório, conexões, caminho mais curto) rodam no navegador
sobre o grafo carregado e **não** têm endpoint.

## Base URLs

| Ambiente | `/api/v1` | Data API |
|---|---|---|
| Local | `http://127.0.0.1:8000/api/v1` (ou `/api/v1` via proxy do Vite) | `http://localhost:3001/rest` |
| `preview` | `https://<id-do-preview>--conecte-os-globais.amplify.app/api/v1` | URL em `AMPLIFY_BACKEND_URL` do ambiente |
| `production` | `https://conecte-os-globais.amplify.app/api/v1` | `https://conecte-os-globais.backend.amplify.app/rest` |

---

## `/api/v1` (servidor Node)

### `GET /api/v1/health`

**Response** `200 OK`

```json
{
  "status": "healthy",
  "message": "API is running successfully"
}
```

### `GET /api/v1/atores/{name}`

Nome do ator com a URL da foto de perfil do primeiro resultado de `/search/person` no TMDB.

| Parâmetro | Tipo | Descrição |
|-----------|------|-----------|
| `name` | string (path, URL-encoded, 1–200 caracteres) | Nome do ator |

**Response** `200 OK`

```json
{
  "id": "Aisha Jambo",
  "name": "Aisha Jambo",
  "img": "https://image.tmdb.org/t/p/w185/gXKT4cBmlq9YEUZ408jcav74ZQa.jpg"
}
```

`img` é `""` quando o TMDB não tem foto (o tabuleiro mostra a imagem padrão). As URLs vêm
no tamanho `w185` (ver [03 - Backend](./03-backend.md)).

### `GET /api/v1/novelas/{name}`

Nome da novela com a URL do poster da primeira série com `origin_country[0] === "BR"`
em `/search/tv` no TMDB.

| Parâmetro | Tipo | Descrição |
|-----------|------|-----------|
| `name` | string (path, URL-encoded, 1–200 caracteres) | Nome da novela |

**Response** `200 OK`

```json
{
  "id": "Cama de Gato",
  "name": "Cama de Gato",
  "img": "https://image.tmdb.org/t/p/w185/2MUm6SvV8DdGNeXVS8dfTUCnXx7.jpg"
}
```

### Códigos de erro

Corpo: `{ "detail": "<mensagem>" }`.

| Código | Quando |
|--------|--------|
| `400` | Nome vazio ou com mais de 200 caracteres |
| `401` | Token TMDB inválido |
| `404` | Recurso não encontrado na API TMDB |
| `500` | `TMDB_API_TOKEN` não configurado, ou erro inesperado |
| `502` | Outro erro do TMDB ou falha de rede até ele |
| `504` | Timeout (30 s) na requisição ao TMDB |

### Autenticação e CORS

As rotas são públicas. O servidor autentica no TMDB com `TMDB_API_TOKEN` (segredo do
Amplify). Como as rotas ficam na mesma origem do site, não há CORS a configurar.

Respostas bem-sucedidas são guardadas em cache em memória por 1 hora, por instância.

---

## Data API (backend Amplify)

PostgREST-compatível. O navegador chama com o SDK `@aws-amplifygen3/backend-client-js`;
abaixo, o equivalente em HTTP. Toda requisição leva o header `apikey` com a chave
publicável (`AMPLIFY_BACKEND_PUBLISHABLE_KEY`; local: `hpk_v1.local`).

### Ler nós

```bash
curl "$AMPLIFY_BACKEND_URL/rest/nodes?select=id,label,name&order=id&limit=1000&offset=0" \
  -H "apikey: $KEY"
```

```json
[{ "id": "ator_Afrnio_Gama", "label": "Ator", "name": "Afrânio Gama" }]
```

### Ler arestas

```bash
curl "$AMPLIFY_BACKEND_URL/rest/edges?select=id,source_id,target_id,personagem&order=id&limit=1000&offset=0" \
  -H "apikey: $KEY"
```

```json
[{ "id": "ator_Aisha_Jambo_acted_in_novela_Cabocla__2_verso",
   "source_id": "ator_Aisha_Jambo", "target_id": "novela_Cabocla__2_verso", "personagem": "Ritinha" }]
```

### Contar linhas

```bash
curl -I "$AMPLIFY_BACKEND_URL/rest/edges?select=id" -H "apikey: $KEY" -H "Prefer: count=exact"
# content-range: */20658
```

### Regras

- No máximo **1.000 linhas** por leitura, qualquer que seja o `limit`: pagine com
  `limit`/`offset` (ou `Range`) e `order`.
- Só leitura: `POST`/`PATCH`/`DELETE` respondem `401` com `42501 permission denied`.
- Filtros seguem a sintaxe PostgREST (`name=eq.Aisha%20Jambo`, `label=eq.Novela`,
  `source_id=in.(a,b)`).
- O backend aceita chamadas do navegador vindas das URLs do próprio app no Amplify. Outra
  origem (como um dev server fora do `local run`) precisa entrar em
  `backend.auth.trustedOrigins` no `amplify.jsonc`.

---

## Histórico: rotas de grafo removidas

| Antes (FastAPI/Neo4j) | Agora |
|---|---|
| `GET /atores/random` | `getRandomAtor()` no navegador |
| `GET /atores/{name}/novelas` | `listNovelasByAtor(name)` |
| `GET /novelas/{name}/atores` | `listAtoresByNovela(name)` |
| `POST /graph/shortest_path` | `findFilterShortestPath(iniciais, jogados)` → `cy.aStar()` |
| Swagger em `/docs` | Não existe no servidor Node |
