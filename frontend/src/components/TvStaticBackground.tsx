import { useEffect, useRef } from "react";

interface TvStaticBackgroundProps {
  /** 0 a 1: quanto do chuvisco aparece por cima do fundo da tela */
  opacity?: number;
}

/**
 * Chuvisco de TV analógica: ruído de pixels cinza a ~20 fps.
 * Com `prefers-reduced-motion`, desenha um quadro só e para.
 */
export default function TvStaticBackground({ opacity = 0.7 }: TvStaticBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animId: number;
    let lastTime = 0;
    const interval = 1000 / 20; // ~20 fps, picotado como TV antiga

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      // escala 0.35: grão fino, mas ainda com textura de pixel
      canvas.width = Math.max(1, Math.ceil(parent.clientWidth * 0.35));
      canvas.height = Math.max(1, Math.ceil(parent.clientHeight * 0.35));
    };

    const paint = () => {
      const w = canvas.width;
      const h = canvas.height;
      const imageData = ctx.createImageData(w, h);
      const buf = new Uint32Array(imageData.data.buffer);
      for (let i = 0; i < buf.length; i++) {
        const v = (Math.random() * 256) | 0;
        buf[i] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
      ctx.putImageData(imageData, 0, 0);
    };

    const draw = (time: number) => {
      animId = requestAnimationFrame(draw);
      if (time - lastTime < interval) return;
      lastTime = time;
      paint();
    };

    resize();
    if (reduceMotion) paint();
    else animId = requestAnimationFrame(draw);

    const ro = new ResizeObserver(() => {
      resize();
      if (reduceMotion) paint();
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        imageRendering: "pixelated",
        opacity,
        transition: "opacity 250ms ease",
        mixBlendMode: "screen",
        pointerEvents: "none",
        zIndex: 1,
      }}
    />
  );
}
