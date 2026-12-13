/**
 * tmdb.ts — integração com a API do TMDB (The Movie Database).
 * Porte do backend FastAPI (backend/app/api/service.py) para o servidor Node do Amplify.
 * Docs: https://developers.themoviedb.org/3
 */
export const TMDB_BASE_URL = "https://api.themoviedb.org/3";
export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

/**
 * Tamanho das imagens pedidas ao TMDB. O nó do tabuleiro tem 72 px e, com o zoom de
 * enquadramento (até 1,3×) numa tela 2×, precisa de ~190 px: `w185` basta. O "original"
 * pesava 70–550 KB por imagem; `w185` pesa 16–25 KB. Perfis só têm w45, w185, h632 e
 * original; pôsteres têm w92…w780 e original.
 */
export const IMAGE_SIZE = { profile: "w185", poster: "w185" } as const;
export type ImageKind = keyof typeof IMAGE_SIZE;

export class TMDBError extends Error {
  constructor(
    public readonly status: 401 | 404 | 500 | 502 | 504,
    message: string,
  ) {
    super(message);
  }
}

interface TMDBTvResult {
  poster_path?: string | null;
  origin_country?: string[];
}
interface TMDBPersonResult {
  profile_path?: string | null;
}
interface TMDBSearch<T> {
  results?: T[];
}

export interface TMDBClientOptions {
  /** Bearer token (v4). Lido de TMDB_API_TOKEN quando omitido. */
  token?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export class TMDBClient {
  private readonly token: string | undefined;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(opts: TMDBClientOptions = {}) {
    this.token = opts.token ?? process.env.TMDB_API_TOKEN;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 30_000;
  }

  private async request<T>(endpoint: string, params: Record<string, string | number>): Promise<T> {
    if (!this.token) {
      throw new TMDBError(500, "TMDB_API_TOKEN não configurado");
    }
    const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
    url.searchParams.set("language", "pt-BR");
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
        throw new TMDBError(504, "Timeout na requisição para TMDB API");
      }
      throw new TMDBError(502, "Falha ao contatar a TMDB API");
    }
    if (res.status === 401) throw new TMDBError(401, "Token de acesso TMDB inválido");
    if (res.status === 404) throw new TMDBError(404, "Recurso não encontrado na TMDB API");
    if (!res.ok) throw new TMDBError(502, `Erro na TMDB API: ${res.status}`);
    return (await res.json()) as T;
  }

  /** Primeira série brasileira (origin_country[0] === "BR") da busca; null se não houver. */
  async searchTvShow(query: string): Promise<TMDBTvResult | null> {
    const data = await this.request<TMDBSearch<TMDBTvResult>>("/search/tv", { query, page: 1 });
    return data.results?.find((r) => r.origin_country?.[0] === "BR") ?? null;
  }

  /** Primeira pessoa da busca; null se não houver. */
  async searchPerson(query: string): Promise<TMDBPersonResult | null> {
    const data = await this.request<TMDBSearch<TMDBPersonResult>>("/search/person", { query, page: 1 });
    return data.results?.[0] ?? null;
  }
}

/** URL completa da imagem no tamanho do tipo, ou "" quando o TMDB não tem imagem. */
export function imageUrl(path: string | null | undefined, kind: ImageKind): string {
  return path ? `${TMDB_IMAGE_BASE}/${IMAGE_SIZE[kind]}${path}` : "";
}
