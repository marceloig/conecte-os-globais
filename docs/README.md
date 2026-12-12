# 📚 Documentação Técnica — Conecte os Globais

Bem-vindo à documentação técnica do projeto **Conecte os Globais**.

## Índice

| Documento | Descrição |
|-----------|-----------|
| [01 - Visão Geral](./01-visao-geral.md) | Introdução ao projeto, conceito do jogo, objetivos e testes |
| [02 - Arquitetura](./02-arquitetura.md) | Arquitetura no AWS Amplify Gen 3, componentes e fluxo de dados |
| [03 - Backend](./03-backend.md) | Backend Amplify (Postgres + Data API) e servidor Node (proxy TMDB) |
| [04 - Frontend](./04-frontend.md) | Aplicação React, carga do grafo, componentes e configuração |
| [05 - Dados do Grafo](./05-banco-de-dados.md) | Modelo de grafo no Postgres, migrations geradas dos CSVs e consulta via Cytoscape |
| [06 - Web Scraping](./06-web-scraping.md) | Spider Scrapy, pipeline de coleta e processamento de dados |
| [07 - API Reference](./07-api-reference.md) | Endpoints `/api/v1` e leitura do grafo pela Data API |
| [08 - Deploy e Infraestrutura](./08-deploy-infraestrutura.md) | Amplify Gen 3, ambientes, segredos e CI/CD com GitHub Actions |
| [09 - Guia de Desenvolvimento](./09-guia-desenvolvimento.md) | Setup local, comandos úteis e fluxo de trabalho |

## Stack Tecnológica

```
Frontend:  React 19 · TypeScript · Vite · Cytoscape.js · Radix UI · Tailwind CSS
Backend:   AWS Amplify Gen 3 (Postgres + Data API) · Node.js + Hono (proxy TMDB)
Grafo:     Tabelas nodes/edges no Postgres, lidas 1x e consultadas por Cytoscape headless
Scraping:  Scrapy
Imagens:   TMDB API
Deploy:    AWS Amplify Gen 3 · GitHub Actions (OIDC)
```
