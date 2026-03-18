export type PieceId =
  | "T1_BIG"
  | "T2_BIG"
  | "T3_MED"
  | "T4_SMALL"
  | "T5_SMALL"
  | "SQ"
  | "PARA";

export type PieceType = "triangle" | "square" | "parallelogram";

export type Point = { x: number; y: number };

export type PieceDef = {
  id: PieceId;
  label: string;
  type: PieceType;
  // pontos no espaço local (origem 0,0 no canto superior esquerdo)
  points: Point[];
  // centro local (pra rotacionar em torno de algo consistente)
  cx: number;
  cy: number;
  canFlip?: boolean; // só o paralelogramo
};

export type PieceState = {
  id: PieceId;
  x: number;
  y: number;
  rot: number; // graus 
  flipX: boolean;
  z: number;
  color: string;
};

export const PIECES: PieceDef[] = [
  // Base em unidades simples (escala visual boa)
  // Triângulos são right isosceles (45-45-90)
  { id: "T1_BIG", label: "Triângulo grande 1", type: "triangle", points: [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 0, y: 200 }], cx: 70, cy: 70 },
  { id: "T2_BIG", label: "Triângulo grande 2", type: "triangle", points: [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 0, y: 200 }], cx: 70, cy: 70 },

  { id: "T3_MED", label: "Triângulo médio", type: "triangle", points: [{ x: 0, y: 0 }, { x: 140, y: 0 }, { x: 0, y: 140 }], cx: 50, cy: 50 },

  { id: "T4_SMALL", label: "Triângulo pequeno 1", type: "triangle", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 100 }], cx: 36, cy: 36 },
  { id: "T5_SMALL", label: "Triângulo pequeno 2", type: "triangle", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 100 }], cx: 36, cy: 36 },

  { id: "SQ", label: "Quadrado", type: "square", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], cx: 50, cy: 50 },

  // Paralelepípedo (paralelogramo): losango inclinado
  { id: "PARA", label: "Paralelogramo", type: "parallelogram", canFlip: true,
    points: [{ x: 30, y: 0 }, { x: 130, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }],
    cx: 65, cy: 50
  },
];

export const DEFAULT_COLORS: Record<PieceId, string> = {
  T1_BIG: "#ff6b6b",
  T2_BIG: "#ffd93d",
  T3_MED: "#6bcB77",
  T4_SMALL: "#4d96ff",
  T5_SMALL: "#9d4edd",
  SQ: "#f9844a",
  PARA: "#00bbf9",
};

export function squarePresetState(): PieceState[] {
  const ox = 40;
  const oy = 40;

  const mk = (
    id: PieceId,
    x: number,
    y: number,
    rot: number,
    flipX: boolean,
    z: number
  ): PieceState => ({
    id,
    x,
    y,
    rot,
    flipX,
    z,
    color: DEFAULT_COLORS[id],
  });

  return [
    // 🔺 Triângulo grande (topo)
    // ocupa metade superior do quadrado
    mk("T1_BIG", ox + 100, oy + 0, 225, false, 1),

    // 🔺 Triângulo grande (esquerda)
    mk("T2_BIG", ox + 0, oy + 100, 135, false, 2),

    // 🔺 Triângulo pequeno (topo direito)
    mk("T4_SMALL", ox + 300, oy + 100, 90, false, 3),

    // ◼ Quadrado (centro direito)
    mk("SQ", ox + 260, oy + 220, 45, false, 4),

    // 🔺 Triângulo médio (base direita)
    mk("T3_MED", ox + 200, oy + 360, 180, false, 5),

    // ▱ Paralelogramo (base esquerda)
    // tangram clássico SEMPRE usa flip
    mk("PARA", ox + 120, oy + 340, 0, true, 6),

    // 🔺 Triângulo pequeno (centro inferior)
    mk("T5_SMALL", ox + 180, oy + 280, 225, false, 7),
  ];
}


// ✅ Deixa esse como “padrão de inicialização”
export function initialState(): PieceState[] {
  return squarePresetState();
}

