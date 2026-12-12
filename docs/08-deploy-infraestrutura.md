# 08 — Deploy e Infraestrutura

O app roda no **AWS Amplify Gen 3** como um único app, `conecte-os-globais`, na conta
`349421152267`, região `us-east-2`. Um `aws amplifygen3 deploy` publica de uma vez o site,
o servidor Node e as migrations do banco.

## Ambientes

| Ambiente | URL | Deploy |
|---|---|---|
| `preview` | https://preview-wbaj--conecte-os-globais.amplify.app | `aws amplifygen3 deploy` (padrão) |
| `production` | https://conecte-os-globais.amplify.app | GitHub Actions no push da `main`, ou `aws amplifygen3 deploy -e production` |

Cada ambiente tem o **próprio banco** (branch do backend) e os próprios segredos. Cada
deployment também tem uma URL única (`https://<id>--conecte-os-globais.amplify.app`).

## Configuração (`frontend/amplify.jsonc`)

```jsonc
{
  "name": "conecte-os-globais",
  "env": { "production": {}, "preview": {} },
  "deploy": {
    "install": "npm ci",
    "build": "npx @aws-amplifygen3/adapter-nodejs build --entrypoint server-dist/index.js --route /api --static-dir dist",
    "output_directory": ".amplify"
  },
  "backend": {}
}
```

- **`deploy.build`**: o `adapter-nodejs` roda o `npm run build` do projeto (`tsc` + `vite
  build` + compilação de `server/`), empacota `server-dist/index.js` como servidor das
  rotas `/api/*` e serve o restante a partir de `dist/`. A saída vai para `.amplify/`.
- **`backend: {}`**: liga o backend (Postgres + Data API) com as configurações padrão.
  Cada deploy aplica as migrations de `frontend/migrations/` que ainda não rodaram no
  ambiente de destino.
- O build roda no Amplify em Node.js 24. As variáveis `AMPLIFY_BACKEND_URL` e
  `AMPLIFY_BACKEND_PUBLISHABLE_KEY` são injetadas no build e inlinadas no bundle pelo Vite.

O que commitar e o que não:

| Arquivo | Commitar? |
|---|---|
| `amplify.jsonc`, `migrations/`, `.amplifyignore` | Sim |
| `.amplify/`, `dist/`, `server-dist/` | Não (saída de build) |
| `.secrets/`, `amplify.local.json` | **Nunca** (senha e estado da stack local) |

`.amplifyignore` (sintaxe do `.gitignore`) define o que o `deploy` não envia:
`node_modules/`, `dist/`, `server-dist/`, `.amplify/`, `.secrets/`, `amplify.local.json`, `.env*`.

## Variáveis e segredos

| Nome | Tipo | Como definir |
|---|---|---|
| `TMDB_API_TOKEN` | Segredo, lido pelo servidor Node em runtime | `aws amplifygen3 var set TMDB_API_TOKEN --secret -e <env>` (lê o valor do stdin) |
| `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | Injetadas pelo Amplify | Nada a fazer |

```bash
cd frontend
printf %s "$TMDB_API_TOKEN" | aws amplifygen3 var set TMDB_API_TOKEN --secret -e production
aws amplifygen3 var list -e production
```

Uma variável nova só vale a partir do próximo deploy. Segredos nunca vão para o
`amplify.jsonc`, para o GitHub ou para variáveis `VITE_*`.

## Deploy manual

Pré-requisitos: AWS CLI v2 recente (com `aws amplifygen3`), credenciais da conta
(`AWS_PROFILE=camarim` nesta máquina) e Node.js 22.12+.

```bash
cd frontend
aws amplifygen3 app list                 # confere as credenciais
npm run build                            # opcional: mesmo build que o Amplify roda
aws amplifygen3 deploy                   # preview
aws amplifygen3 deploy -e production     # produção (confira o preview antes)
```

A saída mostra as migrations aplicadas, o build, a URL (`Visit:`) e um teste de
`/health` do backend. Para acompanhar:

```bash
aws amplifygen3 deployment list -e production
aws amplifygen3 migration list -e production
aws amplifygen3 logs get -e production --since 1h
```

**Rollback**: `aws amplifygen3 rollback -e production` volta para a deployment anterior
sem rebuild. Ele **não** desfaz migrations; para isso, escreva uma migration nova.

> Se o `deploy` parar em `Uploading files` com `The upload did not complete`, a conexão
> com o S3 ficou lenta durante o envio. Confira com `deployment list` se nada foi criado
> e rode o `deploy` de novo.

## CI/CD (GitHub Actions)

Workflow: `.github/workflows/main.yml`.

| Evento | Jobs |
|---|---|
| Pull request para a `main` | `test`: `npm ci`, `npm test`, `npm run build` em `frontend/` |
| Push na `main` | `test` e, se passar, `deploy`: `aws amplifygen3 deploy -e production --app conecte-os-globais` |

O job `deploy` usa o GitHub environment `production`, instala a AWS CLI v2 mais recente
(a do runner pode não ter `amplifygen3`) e entra na AWS por **OIDC**, sem chaves de acesso
guardadas no GitHub. O build roda no Amplify, que injeta as variáveis e os segredos do
ambiente.

### Configuração única

1. **Provedor OIDC do GitHub no IAM** da conta `349421152267`:
   URL `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`.
2. **Role IAM** para o workflow, com trust policy restrita a este repositório e ao
   environment `production`:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Principal": { "Federated": "arn:aws:iam::349421152267:oidc-provider/token.actions.githubusercontent.com" },
       "Action": "sts:AssumeRoleWithWebIdentity",
       "Condition": { "StringEquals": {
         "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
         "token.actions.githubusercontent.com:sub": "repo:marceloig/conecte-os-globais:environment:production"
       } }
     }]
   }
   ```

   Permissões: as ações `amplifygen3:*` que o `deploy` chama, com `Resource` limitado ao
   app e ao ambiente `production`
   (`arn:aws:amplifygen3:us-east-2:349421152267:app/conecte-os-globais/environment/production`
   e `.../environment/production/*`). Ponto de partida, conforme o
   [guia de IAM do backend](https://docs.aws.amazon.com/amplify/latest/userguide/security_iam_backend.html):
   `amplifygen3:CreateDeployment` e `amplifygen3:GetDeployment`, mais as que o `deploy`
   usa antes disso (`GetApp`, `CreateSourceUpload`). Rode o workflow uma vez e acrescente
   o que o erro de `AccessDenied` apontar.
3. **No GitHub** (Settings → Secrets and variables → Actions → *Variables*):
   `AWS_DEPLOY_ROLE_ARN = arn:aws:iam::349421152267:role/<nome-da-role>`.
4. **Environment `production`** no GitHub (Settings → Environments). Opcional: exigir
   aprovação manual antes do deploy.

Alternativa sem workflow: conectar o repositório ao app
(`aws amplifygen3 app edit --git https://github.com/marceloig/conecte-os-globais --git-branch main`),
e o Amplify publica cada push sozinho. Essa opção perde o gate de testes do workflow.

## Desenvolvimento local

```
┌───────────────────────────── Máquina local ─────────────────────────────┐
│                                                                         │
│  Vite :5173 ──/api──▶ Servidor Node :8000 ──▶ TMDB (externo)            │
│     │                                                                   │
│     └──Data API──▶ Stack local do Amplify (container): :3001 API,       │
│                    :5433 Postgres, :54323 GUI, :8025 Mailpit            │
└─────────────────────────────────────────────────────────────────────────┘
```

`aws amplifygen3 local run` sobe a stack local e o Vite. Ele usa Docker por padrão; com
Podman, aponte `DOCKER_HOST` para o socket da máquina Podman (ver
[09 - Guia de Desenvolvimento](./09-guia-desenvolvimento.md)).

## Produção

```
                 https://conecte-os-globais.amplify.app
                                │
            ┌───────────────────┴───────────────────────┐
            │  CDN do Amplify (HTTPS, firewall gerenciado) │
            └──────┬──────────────────────────┬─────────┘
                   │ /*                       │ /api/*
                   ▼                          ▼
            dist/ (estático)          Servidor Node (Hono) ──▶ TMDB
                   │
                   │ Data API (chave publicável, RLS somente leitura)
                   ▼
   https://conecte-os-globais.backend.amplify.app → Postgres (nodes, edges)
```

## Portas (local)

| Porta | Serviço |
|-------|---------|
| `5173` | Vite dev server |
| `8000` | Servidor Node (`npm run dev:server`) |
| `3001` | Data API / auth da stack local |
| `5433` | Postgres local |
| `54323` | GUI do banco local |
| `8025` | Mailpit (e-mails de auth locais) |
