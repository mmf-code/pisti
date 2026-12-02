import { EXAMPLE_KITS, heroPair } from "./examples";
import { siteMeta } from "./site-logos";

export type HandCard = { shop: string; seller: string | null; price: number; logo: string | null; mono: string };

export function heroHand(max = 5): { hand: HandCard[]; offers: number } {
  const pair = heroPair();
  const kit = pair ? EXAMPLE_KITS.get(pair.id) : undefined;
  if (!pair || !kit) return { hand: [], offers: 0 };
  const others = kit.offers.filter((o) => !o.isSource && o.price != null && !o.outlier).sort((a, b) => a.price! - b.price!);
  const hand = others.slice(1, 1 + max).map((o) => {
    const [shop, seller] = o.site.split("/");
    const m = siteMeta(shop);
    return { shop: m.name, seller: seller?.trim() || o.seller || null, price: o.price!, logo: m.logo, mono: m.mono };
  });
  return { hand, offers: others.length };
}
