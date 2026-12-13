/**
 * app.ts — API HTTP (Hono) do Conecte os Globais, servida em `/api` pelo Amplify Gen 3.
 *
 * Substitui o backend FastAPI. O grafo NÃO passa por aqui: vive no Postgres do backend
 * Amplify e o navegador o lê pela Data API. Este servidor só faz proxy de imagens do TMDB,
 * porque o token do TMDB é segredo e não pode ir para o navegador.
 *
 *   GET /api/v1/health
 *   GET /api/v1/atores/:name   -> { id, name, img }
 *   GET /api/v1/novelas/:name  -> { id, name, img }
 */
import { Hono } from "hono";
import { TMDBClient, TMDBError, imageUrl } from "./tmdb.js";

const MAX_NAME_LENGTH = 200;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 5000;

export interface AppOptions {
  tmdb?: TMDBClient;
}

export function createApp(opts: AppOptions = {}) {
  const tmdb = opts.tmdb ?? new TMDBClient();
  const cache = new Map<string, { img: string; expires: number }>();

  /** Cache em memória por instância: poupa chamadas ao TMDB para nomes repetidos. */
  async function cachedImage(key: string, load: () => Promise<string>): Promise<string> {
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.img;
    const img = await load();
    if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(key, { img, expires: Date.now() + CACHE_TTL_MS });
    return img;
  }

  const app = new Hono().basePath("/api/v1");

  app.onError((err, c) => {
    if (err instanceof TMDBError) {
      return c.json({ detail: err.message }, err.status);
    }
    console.error("[api] erro inesperado", err);
    return c.json({ detail: "Erro interno" }, 500);
  });

  app.get("/health", (c) => c.json({ status: "healthy", message: "API is running successfully" }));

  app.get("/atores/:name", async (c) => {
    const name = c.req.param("name");
    if (!name || name.length > MAX_NAME_LENGTH) return c.json({ detail: "Nome inválido" }, 400);
    const img = await cachedImage(`ator:${name}`, async () => imageUrl((await tmdb.searchPerson(name))?.profile_path, "profile"));
    return c.json({ id: name, name, img });
  });

  app.get("/novelas/:name", async (c) => {
    const name = c.req.param("name");
    if (!name || name.length > MAX_NAME_LENGTH) return c.json({ detail: "Nome inválido" }, 400);
    const img = await cachedImage(`novela:${name}`, async () => imageUrl((await tmdb.searchTvShow(name))?.poster_path, "poster"));
    return c.json({ id: name, name, img });
  });

  return app;
}
