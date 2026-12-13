import { describe, it, expect, vi, afterEach } from "vitest";
import { DEFAULT_IMAGES, IMAGE_CROSSORIGIN, imageOrDefault, isDefaultImage, watchImage } from "@/lib/defaultImages";
import { nodeData } from "@/lib/boardNode";

const decode = (uri: string) => decodeURIComponent(uri.replace(/^data:image\/svg\+xml;charset=utf-8,/, ""));

describe("DEFAULT_IMAGES", () => {
  it("são SVGs válidos em data URI, um por tipo", () => {
    for (const uri of Object.values(DEFAULT_IMAGES)) {
      expect(uri.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
      const doc = new DOMParser().parseFromString(decode(uri), "image/svg+xml");
      expect(doc.querySelector("parsererror")).toBeNull();
      expect(doc.documentElement.getAttribute("viewBox")).toBe("0 0 120 120");
      // sem tamanho explícito o navegador usa 300×150 e o nó corta a imagem fora do centro
      expect(doc.documentElement.getAttribute("width")).toBe("120");
      expect(doc.documentElement.getAttribute("height")).toBe("120");
    }
    expect(DEFAULT_IMAGES.ator).not.toBe(DEFAULT_IMAGES.novela);
  });

  it("artista: estrela sobre as 8 listras do tema", () => {
    const svg = decode(DEFAULT_IMAGES.ator);
    expect(svg.match(/<rect x="\d+" y="0" width="15.5"/g)).toHaveLength(8);
    expect(svg).toContain("<path");
  });

  it("novela: TV com as barras de cor dentro da tela", () => {
    const svg = decode(DEFAULT_IMAGES.novela);
    expect(svg).toContain('clip-path="url(#c)"');
    expect(svg.match(/width="15.5"/g)).toHaveLength(8);
  });
});

describe("imageOrDefault", () => {
  it("mantém a URL do TMDB", () => {
    expect(imageOrDefault("ator", "https://image.tmdb.org/t/p/original/a.jpg")).toBe(
      "https://image.tmdb.org/t/p/original/a.jpg",
    );
  });

  it.each([undefined, null, "", "   "])("usa a padrão do tipo quando a imagem é %j", (img) => {
    expect(imageOrDefault("ator", img)).toBe(DEFAULT_IMAGES.ator);
    expect(imageOrDefault("novela", img)).toBe(DEFAULT_IMAGES.novela);
  });

  it("isDefaultImage reconhece só as padrão", () => {
    expect(isDefaultImage(DEFAULT_IMAGES.novela)).toBe(true);
    expect(isDefaultImage("https://image.tmdb.org/x.jpg")).toBe(false);
    expect(isDefaultImage(undefined)).toBe(false);
  });
});

describe("nodeData", () => {
  it("sempre tem img: a do TMDB ou a padrão", () => {
    expect(nodeData({ name: "Ana", type: "ator", direction: "left" }).img).toBe(DEFAULT_IMAGES.ator);
    expect(nodeData({ name: "Xênia", type: "novela", img: "", direction: "right" }).img).toBe(DEFAULT_IMAGES.novela);
    expect(nodeData({ name: "Bia", type: "ator", img: "https://x/b.jpg", direction: "left" }).img).toBe("https://x/b.jpg");
  });

  it("usa o nome como id/label e marca os iniciais", () => {
    expect(nodeData({ name: "Ana", type: "ator", direction: "left", initial: true })).toMatchObject({
      id: "Ana",
      label: "Ana",
      type: "ator",
      direction: "left",
      initial: true,
    });
    expect(nodeData({ name: "Ana", type: "ator", direction: "left" })).not.toHaveProperty("initial");
  });
});

describe("watchImage", () => {
  const RealImage = globalThis.Image;
  afterEach(() => {
    globalThis.Image = RealImage;
    vi.useRealTimers();
  });

  function fakeImage(outcome: "load" | "error" | "hang") {
    globalThis.Image = class {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        if (outcome === "load") queueMicrotask(() => this.onload?.());
        if (outcome === "error") queueMicrotask(() => this.onerror?.());
      }
    } as unknown as typeof Image;
  }

  it("chama onFail quando a imagem não carrega", async () => {
    fakeImage("error");
    const onFail = vi.fn();
    watchImage("https://x/quebrada.jpg", onFail);
    await Promise.resolve();
    expect(onFail).toHaveBeenCalledTimes(1);
  });

  it("não chama onFail quando a imagem carrega", async () => {
    vi.useFakeTimers();
    fakeImage("load");
    const onFail = vi.fn();
    watchImage("https://x/ok.jpg", onFail, 1000);
    await Promise.resolve();
    vi.advanceTimersByTime(2000);
    expect(onFail).not.toHaveBeenCalled();
  });

  it("chama onFail uma vez no timeout", () => {
    vi.useFakeTimers();
    fakeImage("hang");
    const onFail = vi.fn();
    watchImage("https://x/lenta.jpg", onFail, 1000);
    vi.advanceTimersByTime(1500);
    expect(onFail).toHaveBeenCalledTimes(1);
  });

  it("confere a imagem sem CORS, no mesmo modo do tabuleiro", () => {
    // regressão: a conferência sem CORS e o Cytoscape com CORS faziam o navegador bloquear a foto
    let crossOrigin: string | null | undefined = "não lido";
    globalThis.Image = class {
      crossOrigin: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        crossOrigin = this.crossOrigin;
      }
    } as unknown as typeof Image;
    watchImage("https://image.tmdb.org/t/p/original/a.jpg", vi.fn());
    expect(IMAGE_CROSSORIGIN).toBe("null");
    expect(crossOrigin).toBeNull();
  });

  it("ignora as imagens padrão", () => {
    fakeImage("error");
    const onFail = vi.fn();
    watchImage(DEFAULT_IMAGES.ator, onFail);
    expect(onFail).not.toHaveBeenCalled();
  });
});
