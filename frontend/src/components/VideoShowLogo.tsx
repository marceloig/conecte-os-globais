/**
 * Logo "Conecte os Globais" no estilo do Vídeo Show: palavra pequena em cima,
 * palavra grande embaixo, com o "O" trocado pelo bloco de listras coloridas.
 * É um desenho próprio inspirado no programa, não o logo da Globo.
 */
export default function VideoShowLogo() {
  return (
    <h1 className="vs-logo" aria-label="Conecte os Globais">
      <span className="vs-logo__top" aria-hidden="true">
        CONECTE OS
      </span>
      <span className="vs-logo__main" aria-hidden="true">
        GL
        <span className="vs-logo__stripes" data-testid="logo-stripes" />
        BAIS
      </span>
    </h1>
  );
}
