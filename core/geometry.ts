import type { Point, PieceDef, PieceState } from "./pieces";

export function degToRad(deg: number) {
  return (deg * Math.PI) / 180;
}

export function rotatePoint(p: Point, cx: number, cy: number, deg: number): Point {
  const r = degToRad(deg);
  const x = p.x - cx;
  const y = p.y - cy;
  const xr = x * Math.cos(r) - y * Math.sin(r);
  const yr = x * Math.sin(r) + y * Math.cos(r);
  return { x: xr + cx, y: yr + cy };
}

export function flipPointX(p: Point, cx: number, flip: boolean): Point {
  if (!flip) return p;
  // espelha em torno de cx
  return { x: 2 * cx - p.x, y: p.y };
}

export function transformPoints(def: PieceDef, st: PieceState): Point[] {
  // ordem: flip local -> rotate local -> translate global
  return def.points.map((p) => {
    const pf = flipPointX(p, def.cx, st.flipX);
    const pr = rotatePoint(pf, def.cx, def.cy, st.rot);
    return { x: pr.x + st.x, y: pr.y + st.y };
  });
}

export function dist(a: Point, b: Point) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function getVertices(def: PieceDef, st: PieceState): Point[] {
  return transformPoints(def, st);
}
