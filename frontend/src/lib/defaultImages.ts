/**
 * Imagens padrão do tabuleiro, usadas quando o TMDB não tem foto/pôster, a busca falha
 * ou a imagem não carrega. São SVGs embutidos (data URI): nada a mais para baixar.
 *
 *  - Artista: estrela branca sobre as listras do tema (as "estrelas da Globo").
 *  - Novela: TV com barras de cor, a novela "no ar".
 *
 * Desenho próprio; a estrela usa o traçado do ícone `star` do Lucide (licença ISC).
 */
import type { NodeType } from "@/lib/graph";

/** listras do logo do Vídeo Show (mesmos valores de --vs-s1..s8 em index.css) */
const STRIPES = ["#bf60a4", "#e7689f", "#ee8d25", "#f3d539", "#c1d542", "#72c365", "#3997b0", "#51c3dd"];

const bars = STRIPES.map(
  (c, i) => `<rect x="${i * 15}" y="0" width="15.5" height="120" fill="${c}"/>`,
).join("");

const STAR_PATH =
  "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 " +
  ".294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 " +
  "2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 " +
  "9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";

/**
 * width/height explícitos: sem eles o navegador trata o SVG como 300×150 e o
 * Cytoscape (background-fit: cover) corta a imagem fora do centro.
 */
const SVG_OPEN = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">`;

const ATOR_SVG =
  SVG_OPEN +
  bars +
  `<rect width="120" height="120" fill="#120d26" opacity="0.45"/>` +
  `<g transform="translate(30 28) scale(2.5)"><path d="${STAR_PATH}" fill="#fff" stroke="#120d26" stroke-width="1"/></g>` +
  `</svg>`;

const NOVELA_SVG =
  SVG_OPEN +
  `<defs><radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#24718d"/>` +
  `<stop offset="1" stop-color="#120d26"/></radialGradient>` +
  `<clipPath id="c"><rect x="17" y="25" width="86" height="60" rx="6"/></clipPath></defs>` +
  `<rect width="120" height="120" fill="url(#g)"/>` +
  `<rect x="12" y="20" width="96" height="70" rx="10" fill="#0c0c11" stroke="#fff" stroke-width="4"/>` +
  `<g clip-path="url(#c)">${bars}<rect x="0" y="70" width="120" height="20" fill="#120d26"/></g>` +
  `<path d="M44 100h32" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` +
  `</svg>`;

const toDataUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export const DEFAULT_IMAGES: Record<NodeType, string> = {
  ator: toDataUri(ATOR_SVG),
  novela: toDataUri(NOVELA_SVG),
};

/** URL do TMDB quando houver; senão a imagem padrão do tipo do nó */
export function imageOrDefault(type: NodeType, img?: string | null): string {
  const url = img?.trim();
  return url ? url : DEFAULT_IMAGES[type];
}

/**
 * Modo CORS das imagens do tabuleiro: sem CORS. O tabuleiro (Cytoscape) e a conferência
 * de `watchImage` PRECISAM usar o mesmo modo. Com modos diferentes, o navegador reaproveita
 * a resposta sem `Access-Control-Allow-Origin` da requisição sem CORS e bloqueia a do
 * Cytoscape, e o nó fica vazio. O jogo nunca lê os pixels do canvas, então não precisa
 * de CORS. Valor "null" = Cytoscape não define `crossOrigin` na imagem.
 */
export const IMAGE_CROSSORIGIN = "null" as const;

export function isDefaultImage(img: string | undefined): boolean {
  return img === DEFAULT_IMAGES.ator || img === DEFAULT_IMAGES.novela;
}

/**
 * Confere se a imagem carrega no navegador; se não carregar (404, rede, timeout),
 * chama `onFail` para trocar pela imagem padrão. Imagens padrão não são conferidas.
 */
export function watchImage(img: string, onFail: () => void, timeoutMs = 15_000): void {
  if (isDefaultImage(img) || typeof Image === "undefined") return;
  // sem `crossOrigin`: mesmo modo do Cytoscape (IMAGE_CROSSORIGIN = "null")
  const probe = new Image();
  let done = false;
  const fail = () => {
    if (done) return;
    done = true;
    onFail();
  };
  const timer = setTimeout(fail, timeoutMs);
  probe.onload = () => {
    done = true;
    clearTimeout(timer);
  };
  probe.onerror = () => {
    clearTimeout(timer);
    fail();
  };
  probe.src = img;
}
