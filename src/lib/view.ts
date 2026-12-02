import type { Kit, Offer, Step } from "./kit";
import type { PageFixes } from "./page-coach";

export type { PageFixes };

export type Row = {
  key: string;
  platform: string;
  seller: string | null;
  url: string;
  price: number | null;
  inStock: boolean | null;
  isSource: boolean;
  outlier: boolean;
  deltaPct: number | null;
};

export type MarketView = {
  rows: Row[];
  lo: number;
  hi: number;
  median: number;
  sourcePrice: number | null;
  deltaPct: number | null;
  cheaperCount: number;
  sameCount: number;
  cheapest: { platform: string; price: number } | null;
  keptCount: number;
};

export function platformOf(o: Offer): { platform: string; seller: string | null } {
  const slash = o.site.indexOf("/");
  if (slash > 0) return { platform: o.site.slice(0, slash).trim(), seller: o.site.slice(slash + 1).trim() || o.seller };
  return { platform: o.site, seller: o.seller };
}

export function marketView(kit: Kit): MarketView | null {
  const m = kit.market;
  if (!m) return null;
  const rows: Row[] = kit.offers
    .map((o, i) => {
      const { platform, seller } = platformOf(o);
      return {
        key: `${i}-${o.site}`,
        platform,
        seller,
        url: o.url,
        price: o.price,
        inStock: o.inStock,
        isSource: o.isSource,
        outlier: Boolean(o.outlier),
        deltaPct: o.price != null && m.min > 0 ? Math.round(((o.price - m.min) / m.min) * 100) : null,
      };
    })
    .sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || Number(a.isSource) - Number(b.isSource));

  const others = rows.filter((r) => !r.isSource && !r.outlier && r.price != null);
  const src = m.sourcePrice;
  const first = others[0];
  return {
    rows,
    lo: m.min,
    hi: m.max,
    median: m.median,
    sourcePrice: src,
    deltaPct: src != null && m.median > 0 ? Math.round(((src - m.median) / m.median) * 100) : null,
    cheaperCount: src != null ? others.filter((r) => r.price! < src).length : 0,
    sameCount: src != null ? others.filter((r) => r.price === src).length : 0,
    cheapest: first ? { platform: first.platform, price: first.price! } : null,
    keptCount: others.length,
  };
}

export function scanView(kit: Kit): { searched: string[]; found: string[] } {
  const searched: string[] = [];
  for (const c of kit.calls ?? []) {
    if (c.tool !== "Scrape.do") continue;
    const host = c.target.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?]/)[0];
    if (host && !searched.includes(host)) searched.push(host);
  }
  const found: string[] = [];
  for (const o of kit.offers) {
    const p = platformOf(o).platform;
    if (!found.includes(p)) found.push(p);
  }
  return { searched, found };
}

export type Phase = "waiting" | "done" | "failed";

export function stepPhase(step: Step | undefined, live: boolean): Phase {
  if (!step) return live ? "waiting" : "failed";
  if (step.status === "done") return "done";
  if (step.status === "failed" || step.status === "skipped") return "failed";
  return live ? "waiting" : "failed";
}

export type Verdict = "unread" | "alone" | "cheapest" | "tied" | "above";

export function verdictOf(m: MarketView): Verdict {
  if (m.sourcePrice == null) return "unread";
  if (m.keptCount === 0) return "alone";
  if (m.cheaperCount > 0) return "above";
  return m.sameCount > 0 ? "tied" : "cheapest";
}

export function fixesOf(kit: Kit): PageFixes | undefined {
  const f = kit.fixes as Partial<PageFixes> | undefined;
  if (!f || !Array.isArray(f.items)) return undefined;
  if (!f.items.every((i) => i && Array.isArray(i.evidence) && i.insight != null)) return undefined;
  return f as PageFixes;
}

export type Lane = {
  key: string;
  platform: string;
  isSource: boolean;
  rows: Row[];
  min: number;
};

export function marketLanes(market: MarketView, keyOf: (platform: string) => string): Lane[] {
  const kept = market.rows.filter((r) => r.price != null && !r.outlier);
  const byShop = new Map<string, Lane>();
  for (const r of kept) {
    if (r.isSource) continue;
    const key = keyOf(r.platform);
    const lane = byShop.get(key);
    if (lane) lane.rows.push(r);
    else byShop.set(key, { key, platform: r.platform, isSource: false, rows: [r], min: r.price! });
  }
  const lanes = [...byShop.values()].sort((a, b) => a.min - b.min);
  const own = kept.find((r) => r.isSource);
  if (own) lanes.push({ key: "you", platform: own.platform, isSource: true, rows: [own], min: own.price! });
  return lanes;
}

export type PriceScale = {
  at: (price: number) => number;
  broken: "high" | "low" | null;
  lo: number;
  hi: number;
};

const AXIS_PAD = 0.03;

export function priceScale(others: number[], own: number | null): PriceScale {
  const lerp = (p: number, a: number, b: number, ua: number, ub: number) => (b === a ? (ua + ub) / 2 : ua + ((p - a) / (b - a)) * (ub - ua));
  if (!others.length) return { at: () => 0.5, broken: null, lo: own ?? 0, hi: own ?? 0 };
  const lo = Math.min(...others);
  const hi = Math.max(...others);
  const far = Math.max((hi - lo) * 0.75, hi * 0.04);
  if (own != null && own > hi + far) return { at: (p) => (p > hi ? 1 - AXIS_PAD : lerp(p, lo, hi, AXIS_PAD, 0.78)), broken: "high", lo, hi };
  if (own != null && own < lo - far) return { at: (p) => (p < lo ? AXIS_PAD : lerp(p, lo, hi, 0.22, 1 - AXIS_PAD)), broken: "low", lo, hi };
  const a = Math.min(lo, own ?? lo);
  const b = Math.max(hi, own ?? hi);
  return { at: (p) => lerp(p, a, b, AXIS_PAD, 1 - AXIS_PAD), broken: null, lo, hi };
}

export type CouponPlan = {
  pct: number;
  price: number;
  cheaper: number;
  total: number;
  median: number;
};

export function couponPlan(market: MarketView): CouponPlan | null {
  const src = market.sourcePrice;
  if (src == null || src <= 0 || market.keptCount === 0 || src <= market.median) return null;
  const pct = Math.ceil(((src - market.median) / src) * 100);
  if (pct < 1 || pct > 90) return null;
  const price = Math.round(src * (100 - pct)) / 100;
  const others = market.rows.filter((r) => !r.isSource && !r.outlier && r.price != null).map((r) => r.price!);
  return { pct, price, cheaper: others.filter((p) => p < price).length, total: others.length, median: market.median };
}

export type RaisePlan = {
  pct: number;
  price: number;
  cheaper: number;
  total: number;
  ceiling: number;
  limit: "next" | "median";
  median: number;
};

export function raisePlan(market: MarketView): RaisePlan | null {
  const src = market.sourcePrice;
  if (src == null || src <= 0 || market.keptCount === 0 || src >= market.median) return null;
  const others = market.rows.filter((r) => !r.isSource && !r.outlier && r.price != null).map((r) => r.price!);
  const next = Math.min(...others.filter((p) => p > src));
  const limit = next <= market.median ? "next" : "median";
  const ceiling = Math.min(next, market.median);
  const at = (pct: number) => Math.round(src * (100 + pct)) / 100;
  let pct = Math.floor(((ceiling - src) / src) * 100);
  while (pct >= 1 && (limit === "next" ? at(pct) >= ceiling : at(pct) > ceiling)) pct--;
  if (pct < 1) return null;
  const price = at(pct);
  return { pct, price, cheaper: others.filter((p) => p < price).length, total: others.length, ceiling, limit, median: market.median };
}
