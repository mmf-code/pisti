import type { Kit } from "./kit";
import { siteMeta } from "./site-logos";
import arzum from "./examples/jtvihejxwe.json";
import tefal from "./examples/ibnpagbazc.json";
import stanley from "./examples/trtkj6tfmt.json";
import lego from "./examples/m563bvwm5e.json";

const KITS = [arzum, tefal, stanley, lego] as unknown as Kit[];

export const EXAMPLE_KITS: ReadonlyMap<string, Kit> = new Map(KITS.map((k) => [k.id, k]));

export type ExampleCard = {
  id: string;
  brand: string;
  name: string;
  site: string;
  logo: string | null;
  image: string | null;
  offers: number;
  cheaper: number | null;
  median: number | null;
  sourcePrice: number | null;
  reviews: number;
  hasVideo: boolean;
};

export function exampleCards(): ExampleCard[] {
  return KITS.map((k) => {
    const others = k.offers.filter((o) => !o.isSource && o.price != null && !o.outlier);
    const sourcePrice = k.market?.sourcePrice ?? k.offers.find((o) => o.isSource)?.price ?? null;
    const site = k.product?.sourceSite ?? "";
    return {
      id: k.id,
      brand: k.product?.brand ?? "",
      name: shortName(k.product?.name ?? "", k.product?.brand ?? ""),
      site,
      logo: siteMeta(k.product?.sourceUrl || site).logo,
      image: k.media.image.url ?? k.product?.imageUrl ?? null,
      offers: others.length,
      cheaper: sourcePrice == null ? null : others.filter((o) => o.price! < sourcePrice).length,
      median: k.market?.median ?? null,
      sourcePrice,
      reviews: k.voice?.reviewCount ?? 0,
      hasVideo: Boolean(k.media.video.url),
    };
  });
}

export type HeroPair = {
  id: string;
  you: { site: string; price: number };
  them: { shop: string; seller: string | null; price: number; logo: string | null };
  name: string;
  cheaper: number;
  median: number;
};

export function heroPair(): HeroPair | null {
  const k = arzum as unknown as Kit;
  const src = k.market?.sourcePrice ?? null;
  const others = k.offers.filter((o) => !o.isSource && o.price != null && !o.outlier).sort((a, b) => a.price! - b.price!);
  const low = others[0];
  if (src == null || !low || k.market?.median == null) return null;
  const [shop, seller] = low.site.split("/");
  return {
    id: k.id,
    you: { site: hostOf(k.product?.sourceUrl ?? ""), price: src },
    them: { shop, seller: seller ?? null, price: low.price!, logo: siteMeta(shop).logo },
    name: shortName(k.product?.name ?? "", k.product?.brand ?? ""),
    cheaper: others.filter((o) => o.price! < src).length,
    median: k.market.median,
  };
}

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

function shortName(name: string, brand: string) {
  const brandWords = new Set(brand.toLocaleLowerCase("tr").split(/\s+/));
  const words = name.split(/\s+/).filter((w) => w && !brandWords.has(w.toLocaleLowerCase("tr")));
  while (words.length > 1 && /\d{3,}/.test(words[0]) && /^[A-Z0-9-]+$/.test(words[0])) words.shift();
  return words.slice(0, 4).join(" ");
}
