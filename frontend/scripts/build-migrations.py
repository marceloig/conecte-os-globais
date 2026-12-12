#!/usr/bin/env python3
"""
build-migrations.py — converte os 3 CSVs do Neo4j (../../neo4j/*.csv) em migrations
SQL do backend Amplify Gen 3 (Postgres), seguindo o modelo de grafo de propriedades:

  public.nodes  (id, label, name)                                  ~ nós (:Ator / :Novela)
  public.edges  (id, source_id, target_id, label, personagem)      ~ relacionamentos [:ACTED_IN]

Saída (frontend/migrations/):
  <ts>_create_graph.sql          schema + índices + grants + RLS (leitura pública)
  <ts>_seed_graph_nodes.sql      todos os nós
  <ts>_seed_graph_edges_N.sql    arestas, em lotes

Os arquivos são determinísticos (mesmos timestamps fixos): rodar de novo reescreve o
mesmo conteúdo. NUNCA reexecute depois que as migrations foram aplicadas se o CSV mudou:
crie uma migration nova em vez disso (migrations aplicadas não podem ser editadas).

Só usa a stdlib.
"""
from __future__ import annotations

import csv
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
NEO4J_DIR = os.path.join(REPO_ROOT, "neo4j")
OUT_DIR = os.path.abspath(os.path.join(HERE, "..", "migrations"))

ATORES_CSV = os.path.join(NEO4J_DIR, "atores_nodes.csv")
NOVELAS_CSV = os.path.join(NEO4J_DIR, "novelas_nodes.csv")
RELS_CSV = os.path.join(NEO4J_DIR, "relationships.csv")

TS_SCHEMA = "20260101000000"
TS_NODES = "20260101000001"
TS_EDGES_BASE = 20260101000010  # + índice do lote
NODES_PER_STATEMENT = 500
EDGES_PER_STATEMENT = 500
EDGES_PER_FILE = 5000

SCHEMA_SQL = """\
-- Grafo de atores e novelas (migrado do Neo4j).
-- nodes = vértices (label 'Ator' | 'Novela'); edges = arestas (ACTED_IN: ator -> novela).
create table public.nodes (
  id    text primary key,
  label text not null check (label in ('Ator', 'Novela')),
  name  text not null,
  unique (label, name)
);

create table public.edges (
  id         text primary key,
  source_id  text not null references public.nodes (id) on delete cascade,
  target_id  text not null references public.nodes (id) on delete cascade,
  label      text not null default 'ACTED_IN',
  personagem text,
  unique (source_id, target_id, label)
);

-- travessia nos dois sentidos (o jogo trata o grafo como não-dirigido)
create index edges_source_id_idx on public.edges (source_id);
create index edges_target_id_idx on public.edges (target_id);

-- Dados públicos e somente leitura: qualquer visitante (anon) lê, ninguém escreve pela Data API.
alter table public.nodes enable row level security;
alter table public.edges enable row level security;

create policy "nodes_select_public" on public.nodes for select
  to anon, authenticated using (true);
create policy "edges_select_public" on public.edges for select
  to anon, authenticated using (true);

grant select on public.nodes to anon, authenticated;
grant select on public.edges to anon, authenticated;
"""


def q(value: str | None) -> str:
    """Literal SQL de texto (aspas simples dobradas); None/'' -> NULL."""
    if value is None or value == "":
        return "null"
    return "'" + value.replace("\x00", "").replace("'", "''") + "'"


def read_nodes(path: str, label: str) -> list[tuple[str, str, str]]:
    rows = []
    with open(path, newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            name = row["name"].strip()
            if name:
                rows.append((row["~id"].strip(), label, name))
    return rows


def read_edges(path: str, node_ids: set[str]) -> list[tuple[str, str, str, str, str]]:
    rows, seen, skipped, dupes = [], set(), 0, 0
    with open(path, newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            src, tgt = row["~from"].strip(), row["~to"].strip()
            if src not in node_ids or tgt not in node_ids:
                skipped += 1
                continue
            label = row["~label"].strip() or "ACTED_IN"
            key = (src, tgt, label)
            if key in seen:  # mesma relação repetida no CSV
                dupes += 1
                continue
            seen.add(key)
            rows.append((row["~id"].strip(), src, tgt, label, (row.get("personagem") or "").strip()))
    if skipped or dupes:
        print(f"[build-migrations] aviso: {skipped} arestas sem nó, {dupes} duplicadas ignoradas", file=sys.stderr)
    return rows


def insert_statements(table: str, columns: str, tuples: list[str], per_statement: int) -> list[str]:
    out = []
    for i in range(0, len(tuples), per_statement):
        chunk = ",\n  ".join(tuples[i : i + per_statement])
        out.append(f"insert into public.{table} ({columns}) values\n  {chunk};\n")
    return out


def write(name: str, content: str) -> None:
    path = os.path.join(OUT_DIR, name)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(content)
    print(f"[build-migrations] {name} ({len(content) / 1024:.0f} KiB)")


def main() -> int:
    for p in (ATORES_CSV, NOVELAS_CSV, RELS_CSV):
        if not os.path.exists(p):
            print(f"[build-migrations] CSV não encontrado: {p}", file=sys.stderr)
            return 1

    nodes = read_nodes(ATORES_CSV, "Ator") + read_nodes(NOVELAS_CSV, "Novela")
    edges = read_edges(RELS_CSV, {n[0] for n in nodes})

    os.makedirs(OUT_DIR, exist_ok=True)
    write(f"{TS_SCHEMA}_create_graph.sql", SCHEMA_SQL)

    node_tuples = [f"({q(i)}, {q(l)}, {q(n)})" for i, l, n in nodes]
    write(
        f"{TS_NODES}_seed_graph_nodes.sql",
        "-- nós do grafo (atores e novelas)\n"
        + "\n".join(insert_statements("nodes", "id, label, name", node_tuples, NODES_PER_STATEMENT)),
    )

    edge_tuples = [f"({q(i)}, {q(s)}, {q(t)}, {q(l)}, {q(p)})" for i, s, t, l, p in edges]
    for n, start in enumerate(range(0, len(edge_tuples), EDGES_PER_FILE)):
        part = edge_tuples[start : start + EDGES_PER_FILE]
        write(
            f"{TS_EDGES_BASE + n}_seed_graph_edges_{n + 1}.sql",
            f"-- arestas ACTED_IN, lote {n + 1}\n"
            + "\n".join(insert_statements("edges", "id, source_id, target_id, label, personagem", part, EDGES_PER_STATEMENT)),
        )

    atores = sum(1 for n in nodes if n[1] == "Ator")
    print(f"[build-migrations] {atores} atores, {len(nodes) - atores} novelas, {len(edges)} arestas")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
