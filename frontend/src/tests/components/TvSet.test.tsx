import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import TvSet from "@/components/TvSet";
import { STATIC_OPACITY, type TvSignal } from "@/components/tvSignal";

function renderTv(signal: TvSignal, extra: { lowerThird?: React.ReactNode; channel?: number } = {}) {
  return render(
    <TvSet
      signal={signal}
      channel={extra.channel ?? 4}
      lowerThird={extra.lowerThird}
    >
      <div data-testid="board">board</div>
    </TvSet>,
  );
}

describe("TvSet", () => {
  it("sempre renderiza o tabuleiro", () => {
    renderTv("idle");
    expect(screen.getByTestId("board")).toBeInTheDocument();
  });

  it("LED da TV acende só com o jogo no ar", () => {
    const { unmount } = renderTv("idle");
    expect(screen.getByTestId("tv-led")).not.toHaveClass("tv__led--on");
    unmount();
    renderTv("live");
    expect(screen.getByTestId("tv-led")).toHaveClass("tv__led--on");
  });

  it("sem jogo mostra as barras de cor com SEM SINAL", () => {
    renderTv("idle");
    expect(screen.getByTestId("color-bars")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("SEM SINAL");
    expect(screen.queryByText("AO VIVO")).not.toBeInTheDocument();
  });

  it("carregando mostra SINTONIZANDO", () => {
    renderTv("loading");
    expect(screen.getByRole("status")).toHaveTextContent("SINTONIZANDO");
  });

  it("erro mostra FORA DO AR como alerta e esconde as barras", () => {
    renderTv("error");
    expect(screen.getByRole("alert")).toHaveTextContent("FORA DO AR");
    expect(screen.queryByTestId("color-bars")).not.toBeInTheDocument();
  });

  it("ao vivo mostra o OSD AO VIVO e a tarja inferior", () => {
    renderTv("live", { lowerThird: <div data-testid="lt">tarja</div> });
    expect(screen.getByText("AO VIVO")).toBeInTheDocument();
    expect(screen.getByTestId("lt")).toBeInTheDocument();
    expect(screen.queryByTestId("color-bars")).not.toBeInTheDocument();
  });

  it("sintonizando esconde a tarja e marca a tela com a classe de troca de canal", () => {
    renderTv("tuning", { lowerThird: <div data-testid="lt">tarja</div> });
    expect(screen.queryByTestId("lt")).not.toBeInTheDocument();
    expect(screen.getByTestId("tv-screen")).toHaveClass("tv__screen--tuning");
  });

  it("formata o canal com 2 dígitos", () => {
    renderTv("live", { channel: 7 });
    expect(screen.getByText("CH 07")).toBeInTheDocument();
  });

  it("chuvisco é mais forte ao sintonizar do que durante o jogo", () => {
    expect(STATIC_OPACITY.tuning).toBeGreaterThan(STATIC_OPACITY.live);
  });
});
