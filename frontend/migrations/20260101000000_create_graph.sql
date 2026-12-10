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
