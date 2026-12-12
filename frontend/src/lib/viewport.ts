import type { Core } from "cytoscape";

/** zoom máximo ao enquadrar: numa tela grande, poucos nós não viram círculos gigantes */
export const MAX_FIT_ZOOM = 1.3;

/** enquadra todos os elementos e limita o zoom a MAX_FIT_ZOOM, mantendo-os centralizados */
export function fitCapped(cy: Pick<Core, "fit" | "zoom" | "center">, padding: number): void {
  cy.fit(undefined, padding);
  if (cy.zoom() > MAX_FIT_ZOOM) {
    cy.zoom(MAX_FIT_ZOOM);
    cy.center();
  }
}
