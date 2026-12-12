/// <reference types="vite/client" />
/// <reference types="vitest/globals" />

interface ImportMetaEnv {
  /** URL do backend Amplify Gen 3 (injetada no build). */
  readonly AMPLIFY_BACKEND_URL: string;
  /** Chave publicável do backend (injetada no build; segura no navegador). */
  readonly AMPLIFY_BACKEND_PUBLISHABLE_KEY: string;
  /** Base da API do servidor TMDB. Vazio = mesma origem (/api/v1). */
  readonly VITE_API_ENDPOINT?: string;
}
