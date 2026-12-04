export type Depth = "low" | "medium" | "high";

// What the link bar shows for each level. The engine's own settings are not part of this edition.
export const DEPTHS: Record<Depth, { label: string; reviews: number }> = {
  low: { label: "Hızlı", reviews: 30 },
  medium: { label: "Dengeli", reviews: 80 },
  high: { label: "Derin", reviews: 150 },
};

export const DEPTH_ORDER: Depth[] = ["low", "medium", "high"];
export const DEFAULT_DEPTH: Depth = "medium";

export function parseDepth(x: unknown): Depth {
  return x === "low" || x === "medium" || x === "high" ? x : DEFAULT_DEPTH;
}

export function reviewsPerShop(d: Depth): number {
  return DEPTHS[d].reviews;
}
