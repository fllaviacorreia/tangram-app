import type { PieceId } from "./pieces";

const KEY = "tangram.colors.v1";

export function loadColors(): Record<PieceId, string> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveColors(colors: Record<PieceId, string>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(colors));
  } catch {
    // ignore
  }
}
