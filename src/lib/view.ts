import type { Kit, Offer } from "./kit";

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
