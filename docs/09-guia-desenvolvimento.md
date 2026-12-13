# 09 — Guia de Desenvolvimento

## Pré-requisitos

| Ferramenta | Versão Mínima | Uso |
|------------|---------------|-----|
| Node.js | 22.12+ | Frontend, servidor Node e SDK do backend |
| npm | 10+ | Pacotes |
| AWS CLI v2 | Recente, com `aws amplifygen3` | Stack local, deploy, banco |
| Docker **ou** Podman | — | Stack local do backend Amplify |
| Python | 3.10+ | Só para regenerar as migrations a partir dos CSVs |

> Se `aws amplifygen3` responder `invalid choice`, a AWS CLI é antiga demais: atualize-a.

## Setup Local

### 1. Clonar e instalar

```bash
git clone https://github.com/marceloig/conecte-os-globais.git
cd conecte-os-globais/frontend
npm install
```

### 2. Container runtime

Com **Docker** rodando, nada a fazer. Com **Podman**, exporte o socket da máquina antes dos
comandos `local`:

```bash
export DOCKER_HOST=unix://$(podman machine inspect --format '{{.ConnectionInfo.PodmanSocket.Path}}')
```

### 3. Subir backend local + frontend

```bash
aws amplifygen3 local run
```

Isso:
1. sobe a stack local (Postgres + Data API + auth) em container;
2. aplica as migrations pendentes de `migrations/` (o grafo inteiro na primeira vez);
3. inicia o Vite em `http://localhost:5173`, com `AMPLIFY_BACKEND_URL`
   (`http://localhost:3001`) e `AMPLIFY_BACKEND_PUBLISHABLE_KEY` (`hpk_v1.local`).

Rodar só `npm run dev` deixa o app sem as variáveis do backend, e o grafo não carrega.

### 4. Servidor Node (imagens TMDB)

Em outro terminal:

```bash
TMDB_API_TOKEN=<seu token> npm run dev:server   # http://127.0.0.1:8000
```

O Vite encaminha `/api` para ele. Sem o servidor, o jogo funciona, mas sem imagens.

## Comandos Úteis

### Frontend e servidor

```bash
npm test              # vitest (navegador + servidor)
npm run lint          # eslint
npm run build         # tsc + vite build + compila server/
npm run build:migrations   # regenera migrations/*.sql a partir dos CSVs (ver aviso abaixo)
```

### Stack local

```bash
aws amplifygen3 local status
aws amplifygen3 local logs
aws amplifygen3 local stop                 # para e mantém os dados
aws amplifygen3 local migration list
aws amplifygen3 local db query "select label, count(*) from nodes group by label"
aws amplifygen3 local reset                # APAGA os dados locais e reaplica as migrations
```

### Deploy

```bash
aws amplifygen3 deploy                     # preview
aws amplifygen3 deploy -e production       # produção
```

Detalhes em [08 - Deploy e Infraestrutura](./08-deploy-infraestrutura.md).

### Scrapy

```bash
cd scrapy/memoriaglobo
scrapy crawl novelas -O novelas.json
scrapy crawl novelas -O novelas.csv
```

## Fluxo de Trabalho

Toda mudança (código, configuração, migrations, docs) é feita numa branch própria e chega
à `main` por pull request. A regra completa está no steering
[`.kiro/steering/git-workflow.md`](../.kiro/steering/git-workflow.md).

1. Criar a branch a partir da `main` atualizada:
   ```bash
   git fetch origin
   git switch -c feat/minha-mudanca origin/main
   ```
2. Fazer a mudança com testes (Vitest) e commits pequenos no padrão
   [Conventional Commits](https://www.conventionalcommits.org/) (`feat(ui): ...`, `fix(data): ...`).
3. Conferir antes de cada commit: `cd frontend && npm run test && npm run build`.
4. Opcional: publicar a branch no `preview` antes do PR com `aws amplifygen3 deploy` e testar lá.
5. Enviar e abrir o PR:
   ```bash
   git push -u origin feat/minha-mudanca
   gh pr create --base main --fill
   ```
   O GitHub Actions roda os testes e o build no PR e, se passarem, publica no `preview`.
   Confira lá; a URL aparece no PR. O preview é um só: o último PR publicado é o que está no ar.
6. Só o merge na `main` publica em produção (ver [08 - Deploy](./08-deploy-infraestrutura.md)).

### Adicionando uma nova consulta de grafo

1. Implementar a função em `frontend/src/lib/graph.ts`, usando `getFullGraph()`.
2. Adicionar um teste em `frontend/src/tests/lib/graph.test.ts` (monte o grafo com
   `setGraphElements()`).
3. Consumir a função no `GameBoard.tsx` / `App.tsx`.

### Adicionando uma rota no servidor Node

1. Criar a rota em `frontend/server/app.ts` (sob `/api/v1`).
2. Integrações externas ficam em módulos próprios (como `server/tmdb.ts`), com `fetch` injetável.
3. Testar em `frontend/server/app.test.ts` com `app.request(...)` e `fetch` mockado.
4. Segredos novos: `aws amplifygen3 var set NOME --secret -e <env>` em cada ambiente.

### Mudando o schema ou os dados do grafo

1. `aws amplifygen3 local migration create --description "o que muda"`.
2. Escrever o SQL no arquivo novo (tabela nova: com `grant`, `enable row level security` e políticas).
3. `aws amplifygen3 local migration apply` e testar.
4. Abrir o PR: o Actions aplica a migration no `preview`. Conferir lá. A migration chega à
   produção com o merge do PR.

Nunca edite uma migration já aplicada, e não rode `npm run build:migrations` por cima das
existentes: o Amplify recusa arquivos alterados (`checksum_mismatch`). Detalhes em
[05 - Dados do Grafo](./05-banco-de-dados.md).

### Adicionando um novo componente React

1. Criar o componente em `frontend/src/components/`.
2. Importar e usar no componente pai (ex.: `App.tsx` ou `GameBoard.tsx`).

## Estrutura de Branches

Não há branch `develop`: cada branch sai da `main` e volta para ela por PR.

```
main                     ← Produção (merge de PR → deploy em production)
├── feat/<descricao>     ← nova funcionalidade ou comportamento visível
├── fix/<descricao>      ← correção de bug ou de dados
├── refactor/<descricao> ← mudança de código sem mudar comportamento
├── chore/<descricao>    ← ferramentas, dependências, limpeza
├── docs/<descricao>     ← só documentação
└── ci/<descricao>       ← GitHub Actions e pipeline de deploy
```

Nomes em minúsculas, palavras separadas por hífen e sem acento (ex.: `fix/artist-names`).
Não se faz commit nem push direto na `main`, nem force-push em branch já enviada.

## Obtendo Token TMDB

1. Criar conta em [themoviedb.org](https://www.themoviedb.org/).
2. Acessar **Settings → API**.
3. Solicitar uma API key.
4. Copiar o **API Read Access Token** (Bearer token).
5. Usar como `TMDB_API_TOKEN` (shell em dev; `var set --secret` no Amplify).

## Troubleshooting

### Botão mostra "Erro ao carregar o grafo"

O navegador não conseguiu ler `nodes`/`edges`. Verifique no console:
- **"Backend não configurado"**: o app foi iniciado com `npm run dev` em vez de
  `aws amplifygen3 local run`.
- **CORS em `/rest`**: a origem do dev server não é confiável para o backend. Use o
  `local run` (que registra a origem dele) ou adicione a origem em
  `backend.auth.trustedOrigins` no `amplify.jsonc`.
- **`PGRST205` (tabela não existe)**: migrations não aplicadas
  (`aws amplifygen3 local migration list`).

### `local run` falha com `container_runtime_not_found`

Docker parado ou ausente. Inicie o Docker, ou use Podman com `DOCKER_HOST` (setup, passo 2).

### Imagens não carregam (TMDB)

- Em dev: o `npm run dev:server` está rodando com `TMDB_API_TOKEN`?
- No Amplify: `aws amplifygen3 var list -e <env>` mostra `TMDB_API_TOKEN`? Variável
  criada depois do último deploy exige novo deploy.
- Teste o token direto:

```bash
curl -H "Authorization: Bearer SEU_TOKEN" \
  "https://api.themoviedb.org/3/search/person?query=Fernanda+Montenegro&language=pt-BR"
```

### `deploy` para em "The upload did not complete"

Timeout de rede no envio para o S3. Confira com `aws amplifygen3 deployment list -e <env>`
que nada foi criado e tente de novo.
