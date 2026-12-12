#!/usr/bin/env python3
"""
build-name-fixes.py — gera a migration que limpa nomes de artistas com sujeira do scraping.

Uso:
    python3 scripts/build-name-fixes.py migrations/<timestamp>_fix_artist_names.sql

Lê os CSVs de ../neo4j (o mesmo estado que as migrations de seed gravaram no banco) e
escreve SQL explícito, um bloco por nó corrigido:

  - renomeia o nó quando o nome limpo ainda não existe;
  - funde o nó num artista que já existe com o nome limpo, levando as arestas (se o
    artista já tem aresta para a mesma novela, só completa o `personagem` e descarta a
    duplicada);
  - cria nós novos quando um nó juntava várias pessoas;
  - apaga nós que não são artistas.

O personagem que estava grudado no nome ("Artista – Personagem", "Artista (Personagem")
vai para `edges.personagem` quando ele estiver vazio.

Padrões tratados (levantamento de dez/2026):
  1. "Artista – Personagem" / "Artista — Personagem" (com ou sem espaço não separável)
  2. primeira letra cortada ou trocada ("osé Augusto Branco", "lva Niño")
  3. ": Nome" no início
  4. parêntese de personagem cortado ("Ana Barroso (Josiane", "Pedroca Monteiro)")
  5. espaço depois do apóstrofo ("Ema D’ Ávila")
  6. nós que não são uma pessoa (frase da página, várias pessoas num nó)

Não mexe em apóstrofos de sobrenome (D’Ávila), "Jr.", "Corrêa e Castro" nem duplas reais
("Zezé di Camargo e Luciano"). Só stdlib.
"""
from __future__ import annotations

import csv
import os
import re
import sys
import unicodedata
from dataclasses import dataclass, field

HERE = os.path.dirname(os.path.abspath(__file__))
NEO4J_DIR = os.path.abspath(os.path.join(HERE, "..", "..", "neo4j"))

# primeira letra cortada/trocada no scraping: nome sujo -> nome certo
FIRST_LETTER = {
    "osé Augusto Branco": "José Augusto Branco",
    "lberto Perez": "Alberto Perez",
    "halma de Freitas": "Thalma de Freitas",
    "lSelton Mello": "Selton Mello",
    "lva Niño": "Iva Niño",
    "lsabelle Colmenero": "Isabelle Colmenero",
    "lsley Clare": "Isley Clare",
}

# nós que não são uma pessoa só: nome sujo -> (artistas, personagem a gravar ou None)
# lista vazia = apagar o nó (e as arestas dele)
SPECIAL = {
    "Na trilha sonora da segunda temporada de Malhação Múltipla Escolha fizeram sucesso "
    "as músicas: Amor de Verdade, de Paulo Ricardo": ([], None),
    "Flavia Bessone, Laura Rissin e Zé Dassilva": (["Flavia Bessone", "Laura Rissin", "Zé Dassilva"], None),
    # os gêmeos Andrey e Natan Linhares dividiram o Rafinha; os dois já existem no grafo
    "Andrey e Natã Linhares": (["Andrey Linhares", "Natan Linhares"], None),
    # participação especial; "a esposa, Lidiane" não tem nome completo para virar artista
    "Tony Ramos e a esposa, Lidiane": (["Tony Ramos"], "participação especial"),
    # parêntese = nome artístico, que já existe como artista
    "Antonio Carlos (Mussunzinho)": (["Mussunzinho"], None),
}

DASH_RE = re.compile(r"\s*[–—]\s*")
PAREN_OPEN_RE = re.compile(r"^(?P<name>[^()]+?)\s*\((?P<pers>[^()]*)$")


def norm_space(s: str) -> str:
    return re.sub(r"\s+", " ", s.replace("\xa0", " ")).strip()


def clean(name: str) -> tuple[list[str], str | None] | None:
    """(nomes limpos, personagem) para um nome sujo; None se o nome está certo."""
    if name in SPECIAL:
        return SPECIAL[name]
    if name in FIRST_LETTER:
        return [FIRST_LETTER[name]], None
    if "–" in name or "—" in name:
        ator, pers = DASH_RE.split(name.replace("\xa0", " "), maxsplit=1)
        return [norm_space(ator)], (norm_space(pers) or None)
    if name.startswith(":"):
        return [norm_space(name.lstrip(":"))], None
    m = PAREN_OPEN_RE.match(name)
    if m:
        return [norm_space(m["name"])], (norm_space(m["pers"]) or None)
    if name.endswith(")") and "(" not in name:
        return [norm_space(name[:-1])], None
    if "’ " in name:
        return [norm_space(name.replace("’ ", "’"))], None
    return None


def merge_personagem(old_name: str, from_name: str | None, on_edge: str) -> str | None:
    """
    Personagem final de uma aresta do nó sujo.

    O scraping às vezes cortou um parêntese no meio: parte ficou no nome e o resto, com o
    ")" de fecho, no personagem. Ex.: "Ana Barroso (Josiane" + "mulher de Aírton)" ->
    "Josiane, mulher de Aírton"; "Carla Tausz — Dinorah, ..." + "Emiliano Queiroz)" ->
    "Dinorah, ... (Emiliano Queiroz)".
    """
    if old_name in SPECIAL:
        return from_name or on_edge or None
    if not from_name:
        return on_edge or None
    if not on_edge:
        return from_name
    if on_edge.endswith(")") and "(" not in on_edge:
        if PAREN_OPEN_RE.match(old_name):
            return f"{from_name}, {on_edge[:-1].strip()}"
        return f"{from_name} ({on_edge}"
    return on_edge


def new_node_id(name: str, taken: set[str]) -> str:
    """id no mesmo estilo dos CSVs: 'ator_' + ASCII com '_' no lugar do resto."""
    ascii_ = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    base = "ator_" + re.sub(r"[^A-Za-z0-9]", "_", ascii_)
    nid, i = base, 2
    while nid in taken:
        nid, i = f"{base}_{i}", i + 1
    taken.add(nid)
    return nid


def q(v: str | None) -> str:
    return "null" if v is None else "'" + v.replace("'", "''") + "'"


@dataclass
class Edge:
    id: str
    source: str
    target: str
    personagem: str


@dataclass
class Plan:
    sql: list[str] = field(default_factory=list)
    stats: dict[str, int] = field(default_factory=lambda: {"renomeados": 0, "fundidos": 0, "criados": 0, "apagados": 0})


def main(out_path: str) -> int:
    atores = list(csv.DictReader(open(os.path.join(NEO4J_DIR, "atores_nodes.csv"), encoding="utf-8")))
    novelas = {r["~id"] for r in csv.DictReader(open(os.path.join(NEO4J_DIR, "novelas_nodes.csv"), encoding="utf-8"))}
    node_ids = {r["~id"] for r in atores} | novelas

    # mesmo filtro do seed (build-migrations.py): dedup por (from, to, label)
    edges: dict[str, Edge] = {}
    seen: set[tuple[str, str, str]] = set()
    for r in csv.DictReader(open(os.path.join(NEO4J_DIR, "relationships.csv"), encoding="utf-8")):
        key = (r["~from"].strip(), r["~to"].strip(), r["~label"].strip() or "ACTED_IN")
        if key[0] not in node_ids or key[1] not in node_ids or key in seen:
            continue
        seen.add(key)
        edges[r["~id"].strip()] = Edge(r["~id"].strip(), key[0], key[1], (r.get("personagem") or "").strip())

    dirty = {r["~id"]: r["name"].strip() for r in atores if clean(r["name"].strip()) is not None}
    # nome limpo -> id de quem já tem esse nome (só nós que não serão corrigidos)
    by_name = {r["name"].strip(): r["~id"] for r in atores if r["~id"] not in dirty}

    plan = Plan()
    taken_ids = set(node_ids)

    def edges_of(nid: str) -> list[Edge]:
        return [e for e in edges.values() if e.source == nid]

    def has_edge(src: str, tgt: str) -> Edge | None:
        return next((e for e in edges.values() if e.source == src and e.target == tgt), None)

    def set_personagem(e: Edge, pers: str | None, force: bool = False) -> None:
        """grava `pers` na aresta: sempre com force, senão só se ela estiver vazia"""
        if pers and (force or not e.personagem) and e.personagem != pers:
            plan.sql.append(f"update public.edges set personagem = {q(pers)} where id = {q(e.id)};")
            e.personagem = pers

    for old_id, old_name in sorted(dirty.items(), key=lambda kv: kv[1]):
        names, pers = clean(old_name)  # type: ignore[misc]
        plan.sql.append(f"\n-- {old_name!r} -> {names if names else 'APAGAR'}" + (f" (personagem: {pers})" if pers else ""))
        old_edges = edges_of(old_id)

        if not names:
            plan.sql.append(f"delete from public.nodes where id = {q(old_id)};  -- arestas saem em cascata")
            for e in old_edges:
                del edges[e.id]
            plan.stats["apagados"] += 1
            continue

        keep_old = False
        for i, name in enumerate(names):
            target = by_name.get(name)
            if target is None and i == 0:
                # nome limpo ainda não existe: o próprio nó vira o artista
                plan.sql.append(f"update public.nodes set name = {q(name)} where id = {q(old_id)};")
                by_name[name] = old_id
                keep_old = True
                for e in old_edges:
                    set_personagem(e, merge_personagem(old_name, pers, e.personagem), force=True)
                plan.stats["renomeados"] += 1
                continue
            if target is None:
                target = new_node_id(name, taken_ids)
                plan.sql.append(f"insert into public.nodes (id, label, name) values ({q(target)}, 'Ator', {q(name)});")
                by_name[name] = target
                plan.stats["criados"] += 1
            # leva (ou copia, se o nó antigo continua) as arestas para o alvo
            for e in old_edges:
                existing = has_edge(target, e.target)
                if existing:
                    # o artista já tem essa novela: só completa o personagem se estiver vazio
                    set_personagem(existing, merge_personagem(old_name, pers, e.personagem))
                    continue
                if keep_old or i < len(names) - 1:
                    nid = f"{target}_acted_in_{e.target}"
                    p = merge_personagem(old_name, pers, e.personagem)
                    plan.sql.append(
                        "insert into public.edges (id, source_id, target_id, label, personagem) "
                        f"values ({q(nid)}, {q(target)}, {q(e.target)}, 'ACTED_IN', {q(p)});"
                    )
                    edges[nid] = Edge(nid, target, e.target, p or "")
                else:
                    plan.sql.append(f"update public.edges set source_id = {q(target)} where id = {q(e.id)};")
                    e.source = target
                    set_personagem(e, merge_personagem(old_name, pers, e.personagem), force=True)
            if not keep_old and i == len(names) - 1:
                plan.sql.append(f"delete from public.nodes where id = {q(old_id)};")
                for e in edges_of(old_id):
                    del edges[e.id]
                plan.stats["fundidos"] += 1

    # conferências antes de escrever
    final_names = [n for n in by_name]
    assert len(final_names) == len(set(final_names)), "nome duplicado após a limpeza"
    assert all(clean(n) is None for n in final_names), "sobrou nome sujo"
    assert all(e.source in by_name.values() or e.source in novelas for e in edges.values()), "aresta órfã"

    header = (
        "-- Limpa nomes de artistas com sujeira do scraping (gerado por scripts/build-name-fixes.py).\n"
        f"-- {plan.stats['renomeados']} renomeados, {plan.stats['fundidos']} fundidos em artistas existentes, "
        f"{plan.stats['criados']} criados, {plan.stats['apagados']} apagados.\n"
        "-- Dados públicos e somente leitura: sem mudança de schema, grants ou RLS.\n"
    )
    with open(out_path, "w", encoding="utf-8") as fh:
        fh.write(header + "\n".join(plan.sql) + "\n")
    print(f"[build-name-fixes] {len(dirty)} nós sujos -> {plan.stats} -> {out_path}")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__, file=sys.stderr)
        raise SystemExit(2)
    raise SystemExit(main(sys.argv[1]))
