import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import VideoShowLogo from "@/components/VideoShowLogo";

describe("VideoShowLogo", () => {
  it("expõe o nome do jogo como título acessível", () => {
    render(<VideoShowLogo />);
    expect(screen.getByRole("heading", { level: 1, name: "Conecte os Globais" })).toBeInTheDocument();
  });

  it("troca o O pelo bloco de listras", () => {
    render(<VideoShowLogo />);
    expect(screen.getByTestId("logo-stripes")).toHaveClass("vs-logo__stripes");
  });
});
