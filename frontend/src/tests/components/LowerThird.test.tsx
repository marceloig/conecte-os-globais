import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import LowerThird from "@/components/LowerThird";

describe("LowerThird", () => {
  it("mostra só os dois artistas, sem a explicação do jogo", () => {
    render(<LowerThird pair={["Matheus Nachtergaele", "Miguel Rodrigues"]} />);
    const body = screen.getByTestId("lower-third");
    expect(body).toHaveTextContent("HOJE");
    expect(body).toHaveTextContent(/^HOJEMatheus Nachtergaele×Miguel Rodrigues$/);
    expect(body).not.toHaveTextContent(/clique/i);
  });
});
