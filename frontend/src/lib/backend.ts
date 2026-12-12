/**
 * backend.ts — cliente do backend Amplify Gen 3 (Data API do Postgres).
 *
 * A URL e a chave publicável são injetadas no build pelo `define` do vite.config.ts
 * (AMPLIFY_BACKEND_URL / AMPLIFY_BACKEND_PUBLISHABLE_KEY). A chave publicável é segura
 * no navegador: só concede `anon`, e a segurança dos dados fica na RLS das tabelas.
 */
import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | null = null;

export function getBackend() {
  if (!client) {
    const url = import.meta.env.AMPLIFY_BACKEND_URL;
    const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
    if (!url || !key) {
      throw new Error(
        "Backend não configurado: AMPLIFY_BACKEND_URL / AMPLIFY_BACKEND_PUBLISHABLE_KEY ausentes. " +
          "Rode `aws amplifygen3 local run` (local) ou `aws amplifygen3 deploy`.",
      );
    }
    client = createClient(url, key);
  }
  return client;
}
