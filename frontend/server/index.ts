/**
 * index.ts — entrypoint do servidor Node no Amplify Gen 3 (adapter-nodejs).
 * Começa a escutar em HOST/PORT ao carregar, como o adapter exige.
 * Segredo: TMDB_API_TOKEN (aws amplifygen3 var set TMDB_API_TOKEN --secret).
 */
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 8000);
const hostname = process.env.HOST ?? "127.0.0.1";

serve({ fetch: createApp().fetch, port, hostname }, (info) => {
  console.log(`[api] escutando em http://${info.address}:${info.port}`);
});
