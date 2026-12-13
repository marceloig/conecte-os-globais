// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import { createApp } from "./app.js";
import { TMDBClient, imageUrl, IMAGE_SIZE } from "./tmdb.js";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function appWith(fetchImpl: typeof fetch, token: string | undefined = "t") {
  return createApp({ tmdb: new TMDBClient({ token, fetchImpl }) });
}

describe("API /api/v1", () => {
  it("GET /health", async () => {
    const res = await appWith(vi.fn() as unknown as typeof fetch).request("/api/v1/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "healthy", message: "API is running successfully" });
  });

  it("GET /atores/:name devolve a imagem de perfil do primeiro resultado", async () => {
    const f = vi.fn(async () => json({ results: [{ profile_path: "/a.jpg" }, { profile_path: "/b.jpg" }] }));
    const res = await appWith(f as unknown as typeof fetch).request("/api/v1/atores/Aisha%20Jambo");
    expect(await res.json()).toEqual({
      id: "Aisha Jambo",
      name: "Aisha Jambo",
      img: "https://image.tmdb.org/t/p/w185/a.jpg",
    });
    const url = new URL((f.mock.calls[0] as unknown as [URL])[0]);
    expect(url.pathname).toBe("/3/search/person");
    expect(url.searchParams.get("query")).toBe("Aisha Jambo");
    expect(url.searchParams.get("language")).toBe("pt-BR");
  });

  it("GET /novelas/:name escolhe a primeira série brasileira", async () => {
    const f = vi.fn(async () =>
      json({
        results: [
          { poster_path: "/us.jpg", origin_country: ["US"] },
          { poster_path: "/br.jpg", origin_country: ["BR"] },
        ],
      }),
    );
    const res = await appWith(f as unknown as typeof fetch).request("/api/v1/novelas/Cama%20de%20Gato");
    expect((await res.json()).img).toBe("https://image.tmdb.org/t/p/w185/br.jpg");
  });

  it("sem resultado devolve img vazia (não a string 'None')", async () => {
    const f = vi.fn(async () => json({ results: [] }));
    const res = await appWith(f as unknown as typeof fetch).request("/api/v1/atores/Ninguém");
    expect(res.status).toBe(200);
    expect((await res.json()).img).toBe("");
  });

  it("cacheia por nome: segunda chamada não vai ao TMDB", async () => {
    const f = vi.fn(async () => json({ results: [{ profile_path: "/a.jpg" }] }));
    const app = appWith(f as unknown as typeof fetch);
    await app.request("/api/v1/atores/Ana");
    await app.request("/api/v1/atores/Ana");
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("propaga erros do TMDB (401/404) e 500 sem token", async () => {
    const unauthorized = vi.fn(async () => json({}, 401));
    expect((await appWith(unauthorized as unknown as typeof fetch).request("/api/v1/atores/X")).status).toBe(401);
    const notFound = vi.fn(async () => json({}, 404));
    expect((await appWith(notFound as unknown as typeof fetch).request("/api/v1/atores/Y")).status).toBe(404);
    const noToken = appWith(vi.fn() as unknown as typeof fetch, undefined);
    delete process.env.TMDB_API_TOKEN;
    expect((await noToken.request("/api/v1/atores/Z")).status).toBe(500);
  });

  it("rejeita nome longo demais", async () => {
    const res = await appWith(vi.fn() as unknown as typeof fetch).request(`/api/v1/atores/${"a".repeat(201)}`);
    expect(res.status).toBe(400);
  });
});

describe("imageUrl", () => {
  it("pede ao TMDB o tamanho do tipo, não o original", () => {
    expect(imageUrl("/p.jpg", "profile")).toBe(`https://image.tmdb.org/t/p/${IMAGE_SIZE.profile}/p.jpg`);
    expect(imageUrl("/q.jpg", "poster")).toBe(`https://image.tmdb.org/t/p/${IMAGE_SIZE.poster}/q.jpg`);
    expect(imageUrl("/q.jpg", "poster")).not.toContain("/original/");
  });

  it("sem caminho devolve vazio (o tabuleiro usa a imagem padrão)", () => {
    expect(imageUrl(null, "profile")).toBe("");
    expect(imageUrl(undefined, "poster")).toBe("");
    expect(imageUrl("", "poster")).toBe("");
  });
});
