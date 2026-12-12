/**
 * Estado do sinal da TV:
 *  - idle:    nenhum jogo ainda; mostra as barras de cor
 *  - loading: baixando o grafo; barras de cor com aviso
 *  - error:   o grafo não carregou; "fora do ar"
 *  - tuning:  trocando de canal (novo jogo); chuvisco forte por um instante
 *  - live:    jogo em andamento
 */
export type TvSignal = "idle" | "loading" | "error" | "tuning" | "live";

/** opacidade do chuvisco por estado: forte ao sintonizar, leve durante o jogo */
export const STATIC_OPACITY: Record<TvSignal, number> = {
  idle: 0.25,
  loading: 0.25,
  error: 0.85,
  tuning: 1,
  live: 0.12,
};
