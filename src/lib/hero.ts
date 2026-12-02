import { EXAMPLE_KITS, heroPair } from "./examples";
import { siteMeta } from "./site-logos";

export type Market = { name: string; logo: string };

const POOL = [
  "trendyol.com", "hepsiburada.com", "amazon.com.tr", "n11.com", "pazarama.com", "idefix.com", "teknosa.com", "mediamarkt.com.tr",
  "pttavm.com", "a101.com.tr", "vatanbilgisayar.com", "ciceksepeti.com", "migros.com.tr", "koctas.com.tr", "decathlon.com.tr",
  "boyner.com.tr", "kitapyurdu.com", "dr.com.tr", "carrefoursa.com", "e-bebek.com",
];

export function marketPool(): Market[] {
  return POOL.map((d) => siteMeta(d)).flatMap((m) => (m.logo ? [{ name: m.name, logo: m.logo }] : []));
}

export function heroOffers(): number {
  const pair = heroPair();
  const kit = pair ? EXAMPLE_KITS.get(pair.id) : undefined;
  return kit ? kit.offers.filter((o) => !o.isSource && o.price != null && !o.outlier).length : 0;
}
