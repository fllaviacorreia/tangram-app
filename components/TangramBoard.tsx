"use client";

import React from "react";
import { PIECES, initialState, type PieceId, type PieceState, DEFAULT_COLORS } from "@/core/pieces";
import { getVertices, dist } from "@/core/geometry";
import { loadColors, saveColors } from "@/core/storage";

type DragRef = {
  activeId: PieceId | null;
  pointerId: number | null;
  offsetX: number;
  offsetY: number;
};

const BOARD_W = 900;
const BOARD_H = 600;

const TRAY_W = 420;      // área das peças à esquerda
const SNAP_THRESHOLD = 14; // px

export default function TangramBoard() {
  const [pieces, setPieces] = React.useState<PieceState[]>(() => initialState());
  const drag = React.useRef<DragRef>({ activeId: null, pointerId: null, offsetX: 0, offsetY: 0 });

  // carregar cores do localStorage
  React.useEffect(() => {
    const saved = loadColors();
    if (!saved) return;
    setPieces((prev) =>
      prev.map((p) => ({ ...p, color: saved[p.id] ?? p.color }))
    );
  }, []);

  const defsById = React.useMemo(() => {
    const m = new Map<PieceId, (typeof PIECES)[number]>();
    PIECES.forEach((d) => m.set(d.id, d));
    return m;
  }, []);

  function bringToFront(id: PieceId) {
    setPieces((prev) => {
      const maxZ = Math.max(...prev.map((p) => p.z));
      return prev.map((p) => (p.id === id ? { ...p, z: maxZ + 1 } : p));
    });
  }

  function updatePiece(id: PieceId, patch: Partial<PieceState>) {
    setPieces((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function rotate(id: PieceId, delta: number) {
    setPieces((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, rot: normalizeDeg(p.rot + delta) } : p
      )
    );
  }

  function toggleFlip(id: PieceId) {
    setPieces((prev) => prev.map((p) => (p.id === id ? { ...p, flipX: !p.flipX } : p)));
  }

  function normalizeDeg(d: number) {
    let x = d % 360;
    if (x < 0) x += 360;
    return x;
  }

  function getPieceState(id: PieceId) {
    return pieces.find((p) => p.id === id)!;
  }

  function onPointerDown(e: React.PointerEvent, id: PieceId) {
    const st = getPieceState(id);
    bringToFront(id);

    // Captura do pointer garante drag suave mesmo fora do elemento
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    drag.current = {
      activeId: id,
      pointerId: e.pointerId,
      offsetX: e.clientX - st.x,
      offsetY: e.clientY - st.y,
    };
  }

  function onPointerMove(e: React.PointerEvent) {
    const { activeId, pointerId, offsetX, offsetY } = drag.current;
    if (!activeId || pointerId !== e.pointerId) return;

    // Coordenadas no "mundo" do SVG: aqui estamos usando clientX/Y como base simples.
    // MVP: funciona bem se o SVG estiver 1:1. Se você quiser perfeito, dá pra converter com getScreenCTM.
    const x = e.clientX - offsetX;
    const y = e.clientY - offsetY;

    updatePiece(activeId, { x, y });
  }

  function onPointerUp(e: React.PointerEvent) {
    const { activeId, pointerId } = drag.current;
    if (!activeId || pointerId !== e.pointerId) return;

    // aplica snap
    setPieces((prev) => applySnap(prev, activeId, defsById));

    drag.current = { activeId: null, pointerId: null, offsetX: 0, offsetY: 0 };
  }

  function applySnap(prev: PieceState[], movedId: PieceId, defsMap: Map<PieceId, any>) {
    const moved = prev.find((p) => p.id === movedId)!;
    const movedDef = defsMap.get(movedId)!;

    const movedVerts = getVertices(movedDef, moved);

    let best:
      | { dx: number; dy: number; d: number }
      | null = null;

    for (const other of prev) {
      if (other.id === movedId) continue;
      const otherDef = defsMap.get(other.id)!;
      const otherVerts = getVertices(otherDef, other);

      for (const mv of movedVerts) {
        for (const ov of otherVerts) {
          const d = dist(mv, ov);
          if (d <= SNAP_THRESHOLD) {
            const dx = ov.x - mv.x;
            const dy = ov.y - mv.y;
            if (!best || d < best.d) best = { dx, dy, d };
          }
        }
      }
    }

    if (!best) return prev;

    return prev.map((p) =>
      p.id === movedId ? { ...p, x: p.x + best.dx, y: p.y + best.dy } : p
    );
  }

  function setColor(id: PieceId, color: string) {
    setPieces((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, color } : p));

      // persistir só as cores
      const colors = Object.fromEntries(next.map((p) => [p.id, p.color])) as Record<PieceId, string>;
      saveColors(colors);

      return next;
    });
  }

  function randomizeColors() {
    const randHex = () => "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
    setPieces((prev) => {
      const next = prev.map((p) => ({ ...p, color: randHex() }));
      const colors = Object.fromEntries(next.map((p) => [p.id, p.color])) as Record<PieceId, string>;
      saveColors(colors);
      return next;
    });
  }

  function resetColors() {
    setPieces((prev) => {
      const next = prev.map((p) => ({ ...p, color: DEFAULT_COLORS[p.id] }));
      saveColors(DEFAULT_COLORS);
      return next;
    });
  }

 function resetAll() {
  const base = initialState(); // agora já é o preset montado
  const saved = loadColors();

  const next = base.map((p) => ({
    ...p,
    color: saved?.[p.id] ?? p.color,
  }));

  setPieces(next);
}


  const sorted = [...pieces].sort((a, b) => a.z - b.z);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 16, padding: 16 }}>
      {/* Painel */}
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 12 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Tangram MVP</h2>
        <p style={{ marginTop: 6, color: "#6b7280" }}>
          Arraste as peças, gire e use snap. Personalize as cores.
        </p>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <button onClick={resetAll}>Reset</button>
          <button onClick={() => randomizeColors()}>Cores aleatórias</button>
          <button onClick={() => resetColors()}>Reset cores</button>
        </div>

        <div style={{ display: "grid", gap:20 }}>
          {PIECES.map((d) => {
            const st = pieces.find((p) => p.id === d.id)!;
            return (
              <div key={d.id} style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{d.label}</div>
                  <div style={{ fontSize: 12, color: "#6b7280" }}>{d.id}</div>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <input
                    type="color"
                    value={st.color}
                    onChange={(e) => setColor(d.id, e.target.value)}
                    title="Cor da peça"
                  />
                  <button onClick={() => rotate(d.id, -45)} title="Girar -45°">↺</button>
                  <button onClick={() => rotate(d.id, +45)} title="Girar +45°">↻</button>
                  {d.canFlip ? (
                    <button onClick={() => toggleFlip(d.id)} title="Espelhar">⇋</button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <hr style={{ margin: "14px 0", borderColor: "#e5e7eb" }} />

        <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>
          <div><b>Dica:</b> Snap acontece ao soltar a peça perto de um vértice de outra.</div>
          <div><b>Próximo upgrade:</b> validação de silhueta + “dicas”/fantasma.</div>
        </div>
      </div>

      {/* Tabuleiro */}
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
        <svg
          width="100%"
          height={BOARD_H}
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          style={{ background: "#fafafa", touchAction: "none", display: "block" }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {/* área da bandeja */}
          <rect x={0} y={0} width={TRAY_W} height={BOARD_H} fill="#f3f4f6" />
          <text x={16} y={24} fontSize={12} fill="#6b7280">Bandeja</text>

          {/* área do tabuleiro */}
          <rect x={TRAY_W} y={0} width={BOARD_W - TRAY_W} height={BOARD_H} fill="#ffffff" />
          <text x={TRAY_W + 16} y={24} fontSize={12} fill="#6b7280">Tabuleiro</text>

          {/* grade leve */}
          <Grid x0={TRAY_W} w={BOARD_W - TRAY_W} h={BOARD_H} step={40} />

          {sorted.map((st) => {
            const def = defsById.get(st.id)!;

            // monta string points já transformada (global)
            const pts = def.points
              .map((p: any) => {
                // flip local
                const px = st.flipX ? (2 * def.cx - p.x) : p.x;
                const py = p.y;

                // rotate local em torno de (cx,cy)
                const a = (st.rot * Math.PI) / 180;
                const x = px - def.cx;
                const y = py - def.cy;
                const xr = x * Math.cos(a) - y * Math.sin(a) + def.cx;
                const yr = x * Math.sin(a) + y * Math.cos(a) + def.cy;

                // translate global
                return `${xr + st.x},${yr + st.y}`;
              })
              .join(" ");

            return (
              <g key={st.id} style={{ cursor: "grab" }}>
                <polygon
                  points={pts}
                  fill={st.color}
                  stroke="#111827"
                  strokeOpacity={0.25}
                  strokeWidth={2}
                  onPointerDown={(e) => onPointerDown(e, st.id)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function Grid({ x0, w, h, step }: { x0: number; w: number; h: number; step: number }) {
  const lines: JSX.Element[] = [];
  for (let x = x0; x <= x0 + w; x += step) {
    lines.push(<line key={`vx-${x}`} x1={x} y1={0} x2={x} y2={h} stroke="#111827" strokeOpacity={0.05} />);
  }
  for (let y = 0; y <= h; y += step) {
    lines.push(<line key={`hy-${y}`} x1={x0} y1={y} x2={x0 + w} y2={y} stroke="#111827" strokeOpacity={0.05} />);
  }
  return <g>{lines}</g>;
}
