import type { NodeType } from "@/lib/graph";
import { imageOrDefault } from "@/lib/defaultImages";

export interface BoardNodeInput {
  name: string;
  type: NodeType;
  img?: string;
  direction: "left" | "right";
  initial?: boolean;
}

/**
 * `data` de um nó do tabuleiro. `img` sempre existe: a URL do TMDB ou, sem ela, a
 * imagem padrão do tipo (Cytoscape rejeita `background-image` vazio).
 */
export function nodeData(d: BoardNodeInput): Record<string, unknown> {
  const data: Record<string, unknown> = {
    id: d.name,
    label: d.name,
    type: d.type,
    direction: d.direction,
    img: imageOrDefault(d.type, d.img),
  };
  if (d.initial) data.initial = true;
  return data;
}
