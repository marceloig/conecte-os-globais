import { describe, it, expect, vi } from "vitest";
import { fitCapped, MAX_FIT_ZOOM } from "@/lib/viewport";

function fakeCy(zoomAfterFit: number) {
  let zoom = 1;
  const cy = {
    fit: vi.fn(() => { zoom = zoomAfterFit; }),
    zoom: vi.fn((z?: number) => { if (typeof z === "number") zoom = z; return zoom; }),
    center: vi.fn(),
  };
  return { cy, current: () => zoom };
}

describe("fitCapped", () => {
  it("limita o zoom quando o enquadramento amplia demais", () => {
    const { cy, current } = fakeCy(2.5);
    fitCapped(cy as never, 80);
    expect(cy.fit).toHaveBeenCalledWith(undefined, 80);
    expect(current()).toBe(MAX_FIT_ZOOM);
    expect(cy.center).toHaveBeenCalled();
  });

  it("mantém o zoom do enquadramento quando já está abaixo do limite", () => {
    const { cy, current } = fakeCy(0.8);
    fitCapped(cy as never, 60);
    expect(current()).toBe(0.8);
    expect(cy.center).not.toHaveBeenCalled();
  });
});
