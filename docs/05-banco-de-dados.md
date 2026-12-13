# 05 — Dados do Grafo

O grafo de atores, novelas e participações fica no **Postgres do backend AWS Amplify
Gen 3**, em duas tabelas que seguem o modelo de grafo de propriedades usado no Neo4j:
uma de **nós** e uma de **arestas**. O navegador lê as duas uma vez e consulta o grafo
com um Cytoscape headless.

## Modelo

```
public.nodes                         public.edges
┌──────────────────────────┐         ┌───────────────────────────────────────┐
│ id    text  PK           │◀────────│ source_id  text  FK → nodes.id        │
│ label text  'Ator'|'Novela'│◀──────│ target_id  text  FK → nodes.id        │
│ name  text               │         │ id         text  PK                   │
│ popularity real (null)   │         │ label      text  default 'ACTED_IN'   │
│ unique (label, name)     │         │                                       │
└──────────────────────────┘         │ personagem text  (nullable)           │
                                     │ unique (source_id, target_id, label)  │
                                     └───────────────────────────────────────┘
```

| Neo4j (CSV) | Postgres |
|---|---|
| nó `(:Ator)` / `(:Novela)` | linha em `nodes` com `label` `Ator` / `Novela` |
| `~id` do nó | `nodes.id` (ex. `ator_Aisha_Jambo`) |
| `name` | `nodes.name` (ex. `Aisha Jambo`) |
| relação `[:ACTED_IN]` | linha em `edges` com `label` `ACTED_IN` |
| `~from` → `~to` | `source_id` (ator) → `target_id` (novela) |
| `personagem` | `edges.personagem` (`null` quando vazio no CSV) |

- Índices em `edges(source_id)` e `edges(target_id)` permitem percorrer o grafo nos dois
  sentidos (o jogo trata o grafo como **não-dirigido**).
- `on delete cascade` nas FKs: apagar um nó apaga suas arestas.

### Acesso (RLS)

```sql
alter table public.nodes enable row level security;
alter table public.edges enable row level security;
create policy "nodes_select_public" on public.nodes for select to anon, authenticated using (true);
create policy "edges_select_public" on public.edges for select to anon, authenticated using (true);
grant select on public.nodes to anon, authenticated;
grant select on public.edges to anon, authenticated;
```

Os dados são públicos e somente leitura: não há grant de `insert`/`update`/`delete`, então
qualquer escrita pela Data API é recusada.

## Pipeline de dados

```
Scrapy (Memória Globo) ─▶ CSVs em neo4j/ ─▶ scripts/build-migrations.py ─▶ migrations/*.sql
                                                                              │
                         aws amplifygen3 local run / deploy (aplica) ◀────────┘
                                                                              │
                         Postgres (nodes, edges) ─▶ Data API ─▶ loadGraph() ─▶ Cytoscape headless
```

```bash
cd frontend
npm run build:migrations   # python3 scripts/build-migrations.py
```

O script (só stdlib do Python) gera, com timestamps fixos:

| Arquivo | Conteúdo |
|---|---|
| `20260101000000_create_graph.sql` | Tabelas, índices, RLS, políticas e grants |
| `20260101000001_seed_graph_nodes.sql` | 8.003 nós (`insert` em lotes de 500) |
| `20260101000010..14_seed_graph_edges_N.sql` | 20.658 arestas, 5.000 por arquivo |

Saída atual: **7.700 atores · 303 novelas · 20.658 relações**. O `relationships.csv` tem
20.700 linhas; 42 são relações repetidas (mesmo ator, mesma novela) e são ignoradas.

### Limpeza dos nomes de artistas

`20261212200806_fix_artist_names.sql`, gerada por `frontend/scripts/build-name-fixes.py`,
corrige 112 nomes com sujeira do scraping, que continua nos CSVs de origem:

| Padrão | Exemplo | Correção |
|---|---|---|
| Personagem grudado no nome (90) | `Thiago Lacerda – Tiradentes` | Nome antes do travessão; o resto vai para `edges.personagem` |
| Primeira letra cortada ou trocada (7) | `osé Augusto Branco`, `lva Niño` | `José Augusto Branco`, `Iva Niño` |
| `: ` no início (3) | `: Ellen Millet` | `Ellen Millet` |
| Parêntese cortado (4) | `Ana Barroso (Josiane` | `Ana Barroso`, personagem `Josiane, mulher de Aírton` |
| Espaço depois do apóstrofo (4) | `Ema D’ Ávila` | `Ema D’Ávila` |
| Não é uma pessoa só (4) | frase da trilha sonora; `Flavia Bessone, Laura Rissin e Zé Dassilva` | Frase apagada; pessoas separadas |

Quando o nome limpo já existia, os nós foram **fundidos**: as arestas passaram para o
artista existente. Resultado: 7.607 artistas (eram 7.700) e 20.660 arestas. Casos decididos
à mão (no dicionário `SPECIAL` do script): `Antonio Carlos (Mussunzinho)` → `Mussunzinho`;
`Andrey e Natã Linhares` → `Andrey Linhares` e `Natan Linhares`; `Tony Ramos e a esposa,
Lidiane` → `Tony Ramos`.

Não foram alterados: apóstrofos de sobrenome (`D’Ávila`), `Jr.`, sobrenomes com "e"
(`Corrêa e Castro`) e duplas reais (`Zezé di Camargo e Luciano`).

### Popularidade (TMDB)

`nodes.popularity` guarda o campo `popularity` do TMDB, que mede as visualizações diárias
da página da pessoa ou série somadas ao histórico ([doc do TMDB](https://developer.themoviedb.org/docs/popularity-and-trending)).
O jogo usa a coluna para sortear os artistas iniciais (os mais populares saem mais) e para
ordenar as listas de novelas e de elenco.

A migração `*_add_node_popularity.sql` é gerada por `frontend/scripts/build-popularity.mjs`,
que lê os nós do stack local e consulta o TMDB uma vez por nó:

```bash
cd frontend
aws amplifygen3 local run          # stack local com as migrações aplicadas
TMDB_API_TOKEN=... npm run build:popularity
```

| Tipo | Regra de busca | Achados (dez/2026) |
|---|---|---|
| Artista | Primeira pessoa de `/search/person` com trabalho brasileiro ou em português em `known_for`; senão a primeira, se tiver crédito em série brasileira | 5.635 de 7.607 |
| Novela | Primeira série brasileira de `/search/tv` com o mesmo título, sem os sufixos `- 2ª versão`, `- Novela`, `(1980)` | 276 de 303 |

A regra para artistas descarta homônimos estrangeiros (com só o primeiro resultado,
"Johnson" e "Michele" ficavam no topo). Temporadas de Malhação não existem no TMDB e ficam
sem nota. Quem não é achado fica com `popularity` nulo. A popularidade muda todo dia: para
atualizar, rode o script de novo e aplique a migração **nova** que ele gera.

### Atualizando os dados

Migrations aplicadas **não podem ser editadas** (o Amplify guarda o checksum de cada
arquivo e recusa a alteração com `checksum_mismatch`). Então, se os CSVs mudarem:

1. **Não** rode `build-migrations.py` por cima dos arquivos existentes.
2. Crie uma migration nova com a diferença:
   `aws amplifygen3 local migration create --description "atualiza elenco"`
   e escreva os `insert ... on conflict do nothing` / `update` / `delete` necessários.
3. Teste com `aws amplifygen3 local migration apply` e publique com `aws amplifygen3 deploy`.

`deploy` aplica SQL destrutivo (`delete`, `truncate`, `drop`) sem pedir confirmação.

## Consulta no navegador

`loadGraph()` (em `frontend/src/lib/graph.ts`) lê as tabelas em páginas de 1.000 linhas e
monta um Cytoscape **headless**, no formato de *elements*:

```json
{
  "nodes": [
    { "data": { "id": "Aisha Jambo", "label": "Aisha Jambo", "type": "ator" } },
    { "data": { "id": "Cabocla - 2ª versão", "label": "Cabocla - 2ª versão", "type": "novela" } }
  ],
  "edges": [
    { "data": { "id": "Aisha Jambo__Cabocla - 2ª versão",
                "source": "Aisha Jambo", "target": "Cabocla - 2ª versão",
                "personagem": "Ritinha" } }
  ]
}
```

- `id` do nó no Cytoscape = `name` (o jogo identifica nós pelo nome).
- `type` ∈ `{ "ator", "novela" }`, derivado de `nodes.label`.

### Equivalência com as consultas Cypher antigas

| Cypher (Neo4j) | Agora |
|---|---|
| `MATCH (a:Atores) RETURN a ORDER BY rand() LIMIT 1` | `getRandomAtor()`, agora com peso pela popularidade |
| `MATCH (a {name:$n})-[:atua_em]->(n) RETURN n ORDER BY n.name` | `listNovelasByAtor(name)`, agora por popularidade |
| `MATCH (a)-[:atua_em]->(n {name:$n}) RETURN a ORDER BY a.name` | `listAtoresByNovela(name)`, agora por popularidade |
| `shortestPath((src)-[*]-(tgt)) WHERE ALL(n IN nodes(path) WHERE n.name IN $jogados)` | `findFilterShortestPath(iniciais, jogados)` |

O `WHERE ALL` é satisfeito por construção: monta-se o subgrafo induzido pelos nós jogados
(mais os 2 iniciais) e roda-se `aStar({ directed: false })` nele. `grau` = número de
arestas do caminho (`length(path)` no Cypher).

## Arquivos de origem (CSV)

### `atores_nodes.csv`

```csv
~id,~label,name
"ator_Afrnio_Gama","Ator","Afrânio Gama"
"ator_Aisha_Jambo","Ator","Aisha Jambo"
```

### `novelas_nodes.csv`

```csv
~id,~label,name
"novela_Cabocla__2_verso","Novela","Cabocla - 2ª versão"
"novela_Cama_de_Gato","Novela","Cama de Gato"
```

### `relationships.csv`

```csv
~id,~from,~to,~label,personagem
"ator_Afrnio_Gama_acted_in_novela_Cabocla__2_verso","ator_Afrnio_Gama","novela_Cabocla__2_verso","ACTED_IN",
"ator_Aisha_Jambo_acted_in_novela_Cabocla__2_verso","ator_Aisha_Jambo","novela_Cabocla__2_verso","ACTED_IN","Ritinha"
```

## Consultar o banco diretamente

```bash
cd frontend
# local (stack em Docker/Podman)
aws amplifygen3 local db query "select label, count(*) from nodes group by label"
# ambiente publicado
aws amplifygen3 db query "select count(*) from edges" -e production
```

Esses comandos entram como `amplify_admin`, que ignora a RLS; para testar o acesso como
visitante, use a Data API com a chave publicável.
