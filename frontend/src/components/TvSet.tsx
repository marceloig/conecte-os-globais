import type { ReactNode } from "react";
import TvStaticBackground from "./TvStaticBackground";
import { STATIC_OPACITY, type TvSignal } from "./tvSignal";

interface TvSetProps {
  signal: TvSignal;
  /** número do canal no OSD (muda a cada novo jogo) */
  channel: number;
  /** conteúdo da tela (o tabuleiro) */
  children: ReactNode;
  /** tarja inferior, mostrada só com o jogo no ar */
  lowerThird?: ReactNode;
}

function ColorBars({ signal }: { signal: TvSignal }) {
  const message =
    signal === "loading"
      ? { title: "SINTONIZANDO...", hint: "Carregando o elenco das novelas" }
      : { title: "SEM SINAL", hint: "Aperte NOVO JOGO para entrar no ar" };
  return (
    <div className="color-bars" data-testid="color-bars">
      <div className="color-bars__top" />
      <div className="color-bars__mid" />
      <div className="color-bars__low" />
      <div className="color-bars__card" role="status">
        <p className="color-bars__title">{message.title}</p>
        <p className="color-bars__hint">{message.hint}</p>
      </div>
    </div>
  );
}

function OffAir() {
  return (
    <div className="color-bars" data-testid="off-air">
      <div className="color-bars__card" role="alert">
        <p className="color-bars__title">FORA DO AR</p>
        <p className="color-bars__hint">Não deu para carregar o grafo. Recarregue a página.</p>
      </div>
    </div>
  );
}

/**
 * TV de tela plana 16:9 passando um sinal analógico: a moldura ocupa o maior
 * 16:9 que cabe na área disponível, e a imagem tem chuvisco, linhas de
 * varredura e OSD de TV antiga.
 */
export default function TvSet({ signal, channel, children, lowerThird }: TvSetProps) {
  const showBars = signal === "idle" || signal === "loading";
  const onAir = signal === "live" || signal === "tuning";

  return (
    <div className="tv">
      <div className="tv__stage">
        <div className="tv__frame">
          <div className={`tv__screen tv__screen--${signal}`} data-testid="tv-screen">
            <TvStaticBackground opacity={STATIC_OPACITY[signal]} />

            <div className="tv__content">{children}</div>

            {showBars && <ColorBars signal={signal} />}
            {signal === "error" && <OffAir />}
            {signal === "live" && lowerThird}

            <div className="tv__osd tv__osd--left" aria-hidden="true">
              CH {String(channel).padStart(2, "0")}
            </div>
            {onAir && (
              <div className="tv__osd tv__osd--right" aria-hidden="true">
                <span className="tv__osd-dot" />
                AO VIVO
              </div>
            )}
            {signal === "error" && (
              <div className="tv__osd tv__osd--right tv__osd--error" aria-hidden="true">
                SEM SINAL
              </div>
            )}

            <div className="tv__fx tv__scanlines" aria-hidden="true" />
            <div className="tv__fx tv__rollbar" aria-hidden="true" />
            <div className="tv__fx tv__vignette" aria-hidden="true" />
            <div className="tv__fx tv__glare" aria-hidden="true" />
            <div className="tv__fx tv__flicker" aria-hidden="true" />
          </div>

          <span className="tv__badge" aria-hidden="true">GLOBAL</span>
          <span
            className={`tv__led${onAir ? " tv__led--on" : ""}`}
            data-testid="tv-led"
            aria-hidden="true"
          />
        </div>
      </div>
      <div className="tv__stand" aria-hidden="true" />
    </div>
  );
}
