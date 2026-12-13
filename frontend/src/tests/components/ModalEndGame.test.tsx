import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Theme } from "@radix-ui/themes";
import ModalEndGame from "@/components/ModalEndGame";
import type { ShortestPathResult } from "@/lib/graph";

const result: ShortestPathResult = {
  found: true,
  grau: 2,
  nodes: [
    { name: "Ana", type: "ator" },
    { name: "Xênia", type: "novela" },
    { name: "Bia", type: "ator" },
  ],
};

function renderModal(r: ShortestPathResult | null) {
  return render(
    <Theme>
      <ModalEndGame open result={r} />
    </Theme>,
  );
}

describe("ModalEndGame", () => {
  it("mostra o caminho com chips por tipo e o grau", () => {
    renderModal(result);
    expect(screen.getByRole("heading", { name: "Parabéns!" })).toBeInTheDocument();
    expect(screen.getByText("Ana")).toHaveClass("vs-chip--ator");
    expect(screen.getByText("Xênia")).toHaveClass("vs-chip--novela");
    expect(screen.getByText("GRAU DE SEPARAÇÃO 2")).toBeInTheDocument();
  });

  it("mostra a frase de desempenho conforme o grau", () => {
    renderModal(result);
    expect(screen.getByText("Conexão direta! 🎯")).toBeInTheDocument();
  });

  it("sem resultado não mostra frase de desempenho", () => {
    renderModal(null);
    expect(screen.queryByText("Conexão direta! 🎯")).not.toBeInTheDocument();
  });

  it("oferece compartilhar só quando há caminho", () => {
    renderModal(result);
    expect(screen.getByRole("button", { name: "Compartilhar" })).toBeInTheDocument();
  });

  it("sem resultado não oferece compartilhar", () => {
    renderModal(null);
    expect(screen.queryByRole("button", { name: "Compartilhar" })).not.toBeInTheDocument();
  });
});
