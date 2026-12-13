/**
 * graph.ts — camada de dados do grafo no FRONTEND.
 *
 * O grafo (atores, novelas e relações ACTED_IN) é persistido no banco do backend
 * Amplify Gen 3 (Postgres, tabelas `nodes` e `edges`, migrado dos CSVs do Neo4j) e lido
 * pela Data API. `loadGraph()` baixa o grafo UMA vez, monta um Cytoscape HEADLESS em
 * memória e, a partir daí, as consultas são síncronas e locais.
 *
 * Por que Cytoscape headless como índice de travessia:
 *  - expõe aStar/bfs/dijkstra nativos — o que a query `shortestPath` do Cypher fazia.
 *  - o tamanho do grafo (~8 mil nós, ~20 mil arestas) cabe com folga na memória do navegador,
 *    e evita uma ida ao backend a cada jogada.
 *
 * Esta camada expõe os 4 métodos do repositório antigo, com a MESMA semântica:
 *   - getRandomAtor()                         sorteio com peso pela popularidade do TMDB
 *   - listNovelasByAtor(name)                 da mais popular à menos popular
 *   - listAtoresByNovela(name)                do mais popular ao menos popular
 *   - findFilterShortestPath(initial, played) ~ find_filter_shortest_path (shortestPath + WHERE ALL)
 */
import cytoscape, { type Core, type ElementsDefinition, type NodeSingular } from "cytoscape";
import { getBackend } from "@/lib/backend";

export type NodeType = "ator" | "novela";

export interface GraphNodeData {
  id: string;
  label: string;
  type: NodeType;
  /** popularidade do TMDB (scripts/build-popularity.mjs); null quando o TMDB não achou */
  popularity: number | null;
}

export interface PlayedNode {
  /** nome legível, idêntico ao `id` no dataset */
  name: string;
  type: NodeType;
}

export interface ShortestPathResult {
  /** nós do caminho, em ordem, do ator inicial 1 ao ator inicial 2 */
  nodes: PlayedNode[];
  /** grau de separação = número de ARESTAS no caminho (== length(path) no Cypher) */
  grau: number;
  found: boolean;
}

/** Linha da tabela `nodes` (Data API). */
export interface NodeRow {
  id: string;
  label: "Ator" | "Novela";
  name: string;
  popularity?: number | null;
}

/** Linha da tabela `edges` (Data API). */
export interface EdgeRow {
  id: string;
  source_id: string;
  target_id: string;
  personagem: string | null;
}

/**
 * Converte as linhas do banco em `elements` do Cytoscape. O jogo identifica nós pelo
 * NOME legível, então `data.id` = `name` (ids do banco só servem para resolver as arestas).
 */
export function rowsToElements(nodes: NodeRow[], edges: EdgeRow[]): ElementsDefinition {
  const idToName = new Map<string, string>();
  const nodeEls = nodes.map((n) => {
    idToName.set(n.id, n.name);
    return {
      data: {
        id: n.name,
        label: n.name,
        type: (n.label === "Ator" ? "ator" : "novela") as NodeType,
        popularity: n.popularity ?? null,
      } satisfies GraphNodeData,
    };
  });
  const edgeEls: ElementsDefinition["edges"] = [];
  for (const e of edges) {
    const source = idToName.get(e.source_id);
    const target = idToName.get(e.target_id);
    if (!source || !target) continue;
    edgeEls.push({
      data: { id: `${source}__${target}`, source, target, personagem: e.personagem ?? "" },
    });
  }
  return { nodes: nodeEls, edges: edgeEls };
}

/**
 * Instância headless única (singleton) com o grafo COMPLETO.
 * `headless: true` evita qualquer render — é só o índice de grafo em memória.
 */
let fullGraph: Core | null = null;
let loading: Promise<void> | null = null;

/** Instala o grafo em memória a partir de `elements` (usado por loadGraph e pelos testes). */
export function setGraphElements(elements: ElementsDefinition): void {
  fullGraph?.destroy();
  fullGraph = cytoscape({ headless: true, elements });
}

export function isGraphLoaded(): boolean {
  return fullGraph !== null;
}

export function getFullGraph(): Core {
  if (!fullGraph) {
    throw new Error("Grafo ainda não carregado: chame loadGraph() antes.");
  }
  return fullGraph;
}

/** A Data API devolve no máximo 1000 linhas por leitura: paginamos com range(). */
const PAGE_SIZE = 1000;

async function fetchAll<T>(table: "nodes" | "edges", columns: string): Promise<T[]> {
  const backend = getBackend();
  const { count, error: countError } = await backend
    .from(table)
    .select("id", { count: "exact", head: true });
  if (countError) throw new Error(`Falha ao contar ${table}: ${countError.message}`);

  const pages = Math.ceil((count ?? 0) / PAGE_SIZE);
  const results = await Promise.all(
    Array.from({ length: pages }, async (_, i) => {
      const { data, error } = await backend
        .from(table)
        .select(columns)
        .order("id")
        .range(i * PAGE_SIZE, (i + 1) * PAGE_SIZE - 1);
      if (error) throw new Error(`Falha ao ler ${table}: ${error.message}`);
      return (data ?? []) as T[];
    }),
  );
  return results.flat();
}

/** Baixa o grafo do backend (1x) e monta o índice em memória. Chamadas repetidas reutilizam a primeira. */
export function loadGraph(): Promise<void> {
  if (fullGraph) return Promise.resolve();
  if (!loading) {
    loading = (async () => {
      const [nodes, edges] = await Promise.all([
        fetchAll<NodeRow>("nodes", "id,label,name,popularity"),
        fetchAll<EdgeRow>("edges", "id,source_id,target_id,personagem"),
      ]);
      setGraphElements(rowsToElements(nodes, edges));
    })().finally(() => {
      loading = null;
    });
  }
  return loading;
}

/**
 * Peso de cada ator no sorteio inicial: popularidade do TMDB ao quadrado, para os mais
 * populares saírem bem mais vezes (com o valor cru, os 200 primeiros sairiam em ~13% dos
 * sorteios; ao quadrado, em ~30%). Quem não tem nota no TMDB entra com o piso.
 */
export const DRAW_EXPONENT = 2;
export const MIN_DRAW_POPULARITY = 0.1;

export function drawWeight(popularity: number | null | undefined): number {
  return Math.max(popularity ?? 0, MIN_DRAW_POPULARITY) ** DRAW_EXPONENT;
}

/** Sorteia um ator, com chance maior para os mais populares. `random` existe para os testes. */
export function getRandomAtor(random: () => number = Math.random): string {
  const atores = getFullGraph().nodes('[type = "ator"]');
  const weights = atores.map((n) => drawWeight(n.data("popularity")));
  let target = random() * weights.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < atores.length; i++) {
    target -= weights[i];
    if (target < 0) return atores[i].data("label");
  }
  return atores[atores.length - 1].data("label");
}

/**
 * Ordem das listas do jogo: popularidade do TMDB (maior primeiro, sem nota por último);
 * empate pelo nº de vizinhos no grafo (quem fez mais novelas, novela com mais artistas);
 * depois pelo nome.
 */
function byPopularity(a: NodeSingular, b: NodeSingular): number {
  const pa: number = a.data("popularity") ?? -1;
  const pb: number = b.data("popularity") ?? -1;
  if (pa !== pb) return pb - pa;
  const da = a.degree(false);
  const db = b.degree(false);
  if (da !== db) return db - da;
  return (a.data("label") as string).localeCompare(b.data("label") as string, "pt-BR");
}

function neighborsByPopularity(name: string, type: NodeType): string[] {
  const node = getFullGraph().getElementById(name);
  if (node.empty()) return [];
  const labels = node
    .neighborhood(`node[type = "${type}"]`)
    .nodes()
    .sort(byPopularity)
    .map((n) => n.data("label") as string);
  return Array.from(new Set(labels));
}

/** Novelas em que um ator atuou, da mais popular à menos popular. */
export function listNovelasByAtor(ator: string): string[] {
  return neighborsByPopularity(ator, "novela");
}

/** Atores que atuaram numa novela, do mais popular ao menos popular. */
export function listAtoresByNovela(novela: string): string[] {
  return neighborsByPopularity(novela, "ator");
}

/**
 * Caminho mais curto entre os 2 atores iniciais, restrito aos nós JOGADOS.
 *
 * Equivalência com o Cypher antigo:
 *   MATCH path = shortestPath((src)-[*]-(tgt))
 *   WHERE ALL(n in nodes(path) WHERE n.name IN $atores|$novelas jogados)
 *
 * A cláusula `WHERE ALL(... jogados ...)` é satisfeita CONSTRUTIVAMENTE: montamos
 * um subgrafo induzido contendo apenas os nós jogados (incluindo os 2 iniciais) e
 * as arestas entre eles, e rodamos aStar nesse subgrafo. Como o subgrafo já só tem
 * nós permitidos, qualquer caminho encontrado respeita o WHERE ALL automaticamente.
 *
 * O grafo é tratado como NÃO-DIRIGIDO (o Cypher usava `-[*]-`): aStar com
 * `directed: false`.
 */
export function findFilterShortestPath(
  initialAtores: [string, string],
  playedNodes: PlayedNode[],
): ShortestPathResult {
  const notFound: ShortestPathResult = { nodes: [], grau: 0, found: false };

  const [sourceName, targetName] = initialAtores;
  const allowed = new Set(playedNodes.map((n) => n.name));
  // os 2 iniciais sempre fazem parte do conjunto permitido
  allowed.add(sourceName);
  allowed.add(targetName);

  const full = getFullGraph();

  // subgrafo induzido pelos nós jogados
  const allowedNodes = full.nodes().filter((n) => allowed.has(n.id()));
  if (allowedNodes.length < 3) return notFound;
  const induced = allowedNodes.union(allowedNodes.edgesWith(allowedNodes));

  const source = induced.getElementById(sourceName);
  const target = induced.getElementById(targetName);
  if (source.empty() || target.empty()) return notFound;

  const result = induced.aStar({
    root: source,
    goal: target,
    directed: false,
  });

  if (!result.found || !result.path) return notFound;

  const pathNodes = result.path
    .nodes()
    .map((n) => ({ name: n.data("label") as string, type: n.data("type") as NodeType }));

  // length(path) do Cypher = número de arestas = (nós - 1)
  const grau = pathNodes.length - 1;

  return { nodes: pathNodes, grau, found: true };
}
