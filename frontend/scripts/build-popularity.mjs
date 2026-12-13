#!/usr/bin/env node
/**
 * build-popularity.mjs — gera a migração que grava a popularidade do TMDB em `nodes.popularity`.
 *
 *   TMDB_API_TOKEN=... npm run build:popularity
 *
 * - Lê os nós do backend Amplify (padrão: stack local em http://localhost:3001; troque com
 *   AMPLIFY_BACKEND_URL / AMPLIFY_BACKEND_PUBLISHABLE_KEY).
 * - Artista: primeira pessoa de /search/person com algum trabalho brasileiro ou em português
 *   em `known_for`; senão, a primeira pessoa se tiver crédito em série brasileira. Descarta
 *   homônimos estrangeiros, comuns em nomes de uma palavra só.
 * - Novela: primeira série brasileira de /search/tv com o MESMO título, sem os sufixos do nosso
 *   banco ("- 2ª versão", "- Novela", "(1980)"). Temporadas de Malhação não existem no TMDB e
 *   ficam sem nota (a série inteira teria a nota de todas as temporadas).
 * - Quem não for achado fica com popularity NULL (o front usa o nº de novelas como desempate).
 *
 * Aceita token v4 (Bearer) ou chave v3 (32 caracteres hex, vai como api_key).
 * Nunca edite uma migração já aplicada: rode de novo só para gerar uma migração NOVA.
 */
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const TMDB = "https://api.themoviedb.org/3";
const CONCURRENCY = 8;
const token = process.env.TMDB_API_TOKEN;
if (!token) {
  console.error("Defina TMDB_API_TOKEN (token v4 ou chave v3 do TMDB).");
  process.exit(1);
}
const isV3Key = /^[0-9a-f]{32}$/i.test(token);

/** Nome usado na busca do TMDB para uma novela do nosso banco. */
export function novelaSearchName(name) {
  return name
    .replace(/\s*-\s*\d+\s*[ªa]\s*versão$/iu, "")
    .replace(/\s*-\s*novela$/iu, "")
    .replace(/\s*\(\d{4}\)$/u, "")
    .trim();
}

/** Compara títulos sem acento, caixa ou pontuação. */
function normalize(s) {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** A pessoa tem algum trabalho conhecido brasileiro ou em português? Evita homônimos estrangeiros. */
function isBrazilianPerson(person) {
  return (person.known_for ?? []).some(
    (w) => w.original_language === "pt" || (w.origin_country ?? []).includes("BR"),
  );
}

async function tmdb(endpoint, query, attempt = 1) {
  const url = new URL(`${TMDB}${endpoint}`);
  url.searchParams.set("language", "pt-BR");
  if (query !== null) {
    url.searchParams.set("page", "1");
    url.searchParams.set("query", query);
  }
  const headers = {};
  if (isV3Key) url.searchParams.set("api_key", token);
  else headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) }).catch((e) => e);
  if (res instanceof Error || res.status === 429 || res.status >= 500) {
    if (attempt >= 5) throw new Error(`TMDB falhou para "${query}": ${res.status ?? res.message}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
    return tmdb(endpoint, query, attempt + 1);
  }
  if (res.status === 401) throw new Error("TMDB recusou o token (401)");
  if (!res.ok) throw new Error(`TMDB ${res.status} para "${query}"`);
  return res.json();
}

async function popularityOf(node) {
  if (node.label === "Ator") {
    const data = await tmdb("/search/person", node.name);
    const results = data.results ?? [];
    const brazilian = results.find(isBrazilianPerson);
    if (brazilian) return brazilian.popularity;
    // known_for só traz 3 trabalhos: quem ficou famoso fora (Rodrigo Santoro) cai aqui.
    const first = results[0];
    if (!first) return null;
    const credits = await tmdb(`/person/${first.id}/tv_credits`, null);
    return (credits.cast ?? []).some((c) => (c.origin_country ?? []).includes("BR"))
      ? first.popularity
      : null;
  }
  const wanted = normalize(novelaSearchName(node.name));
  const data = await tmdb("/search/tv", novelaSearchName(node.name));
  // A busca é aproximada ("Malhação Sonhos" acha "Malhação"): exige o mesmo título.
  return (
    data.results?.find(
      (r) =>
        r.origin_country?.[0] === "BR" &&
        (normalize(r.name ?? "") === wanted || normalize(r.original_name ?? "") === wanted),
    )?.popularity ?? null
  );
}

async function readNodes() {
  const url = process.env.AMPLIFY_BACKEND_URL ?? "http://localhost:3001";
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "hpk_v1.local";
  const client = createClient(url, key);
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client
      .from("nodes")
      .select("id,label,name")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`Falha ao ler nodes: ${error.message}`);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

const sqlText = (s) => `'${s.replaceAll("'", "''")}'`;

async function main() {
  const nodes = await readNodes();
  console.log(`${nodes.length} nós lidos; consultando o TMDB...`);
  const results = new Array(nodes.length);
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < nodes.length) {
        const i = next++;
        results[i] = await popularityOf(nodes[i]);
        if (++done % 500 === 0) console.log(`  ${done}/${nodes.length}`);
      }
    }),
  );

  const found = nodes
    .map((n, i) => ({ ...n, popularity: results[i] }))
    .filter((n) => n.popularity !== null);
  const count = (label) => [nodes, found].map((l) => l.filter((n) => n.label === label).length);
  const [atores, atoresFound] = count("Ator");
  const [novelas, novelasFound] = count("Novela");

  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const day = new Date().toISOString().slice(0, 10);
  const values = found
    .map((n) => `  (${sqlText(n.id)}, ${Math.round(n.popularity * 10000) / 10000})`)
    .join(",\n");
  const sql = `-- Popularidade do TMDB por nó (gerado por scripts/build-popularity.mjs em ${day}).
-- Artistas: ${atoresFound}/${atores} achados; novelas: ${novelasFound}/${novelas}. Não achados ficam NULL.
-- Usada para sortear os artistas iniciais e ordenar as listas do jogo.
-- Dados públicos e somente leitura: a coluna herda o grant de select e a RLS da tabela.
alter table public.nodes add column popularity real;

update public.nodes as n set popularity = v.popularity
from (values
${values}
) as v (id, popularity)
where n.id = v.id;
`;
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations");
  const file = path.join(dir, `${stamp}_add_node_popularity.sql`);
  writeFileSync(file, sql);
  console.log(`Artistas ${atoresFound}/${atores}, novelas ${novelasFound}/${novelas}`);
  console.log(`Migração: ${path.relative(process.cwd(), file)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
