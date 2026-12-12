/** Base da API do servidor (TMDB). Vazio = mesma origem: `/api/v1/...` (proxy no dev, rota `/api` no Amplify). */
export const API_BASE: string = import.meta.env.VITE_API_ENDPOINT ?? "";

export const env = import.meta.env;
