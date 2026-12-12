import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import VsButton from "@/components/VsButton";

describe("VsButton", () => {
  it("dispara onClick", async () => {
    const onClick = vi.fn();
    render(<VsButton onClick={onClick}>Novo jogo</VsButton>);
    await userEvent.click(screen.getByRole("button", { name: "Novo jogo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("loading desabilita e marca aria-busy", async () => {
    const onClick = vi.fn();
    render(<VsButton loading onClick={onClick}>Carregando</VsButton>);
    const btn = screen.getByRole("button", { name: "Carregando" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("aplica as classes de tom e tamanho", () => {
    render(<VsButton tone="teal" size="sm">Fechar</VsButton>);
    expect(screen.getByRole("button")).toHaveClass("vs-btn", "vs-btn--teal", "vs-btn--sm");
  });

  it("type padrão é button (não envia formulários)", () => {
    render(<VsButton>Ok</VsButton>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
  });
});
