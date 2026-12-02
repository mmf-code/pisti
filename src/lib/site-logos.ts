const SITES: [domain: string, name: string][] = [
  ["a101.com.tr", "A101"],
  ["adoreoyuncak.com", "Adore Oyuncak"],
  ["amazon.com.tr", "Amazon"],
  ["arzum.com.tr", "Arzum"],
  ["avansas.com", "Avansas"],
  ["beymen.com", "Beymen"],
  ["bizdehesapli.com", "Bizdehesapli"],
  ["bonaliva.com", "Bona Liva"],
  ["boyner.com.tr", "Boyner"],
  ["carrefoursa.com", "CarrefourSA"],
  ["ciceksepeti.com", "ÇiçekSepeti"],
  ["decathlon.com.tr", "Decathlon"],
  ["dr.com.tr", "D&R"],
  ["e-bebek.com", "ebebek"],
  ["evkur.com.tr", "Evkur"],
  ["exbilisim.com", "Exbilişim"],
  ["gamemar.com", "Gamemar"],
  ["hepegitim.com", "Hepegitim"],
  ["hepsiburada.com", "Hepsiburada"],
  ["idefix.com", "idefix"],
  ["itopya.com", "İtopya"],
  ["kitapyurdu.com", "Kitapyurdu"],
  ["koctas.com.tr", "Koçtaş"],
  ["medecza.com", "Medecza"],
  ["mediamarkt.com.tr", "MediaMarkt"],
  ["migros.com.tr", "Migros"],
  ["moderneczane.com", "Modern Eczane"],
  ["n11.com", "n11"],
  ["nezih.com.tr", "Nezih"],
  ["ozdilekteyim.com", "Özdilekteyim"],
  ["pazarama.com", "Pazarama"],
  ["petlebi.com", "Petlebi"],
  ["petzen.com.tr", "Petzen"],
  ["pttavm.com", "PttAVM"],
  ["reeder.com.tr", "Reeder"],
  ["sadecekitap.com", "Sadecekitap"],
  ["teknosa.com", "Teknosa"],
  ["toysall.com", "Toysall"],
  ["toyzzshop.com", "Toyzz Shop"],
  ["trendyol.com", "Trendyol"],
  ["troyestore.com", "Troy"],
  ["turkcell.com.tr", "Turkcell"],
  ["ucuzbudur.com", "Ucuzbudur"],
  ["vatanbilgisayar.com", "Vatan"],
  ["akakce.com", "Akakçe"],
];

export type SiteMeta = { key: string; name: string; logo: string | null; mono: string };

const LOGO_DOMAINS = new Set(SITES.map(([d]) => d).filter((d) => d !== "akakce.com"));

export function fold(s: string): string {
  return s
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/\u0307/g, "")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "");
}

const INDEX = new Map<string, string>();
for (const [domain, name] of SITES) {
  INDEX.set(fold(domain), domain);
  INDEX.set(fold(domain.split(".")[0]), domain);
  INDEX.set(fold(name), domain);
}
for (const [alias, domain] of [
  ["amazonturkiye", "amazon.com.tr"],
  ["vatanbilgisayar", "vatanbilgisayar.com"],
  ["ebebek", "e-bebek.com"],
  ["dr", "dr.com.tr"],
  ["troyestore", "troyestore.com"],
] as const) {
  INDEX.set(alias, domain);
}

function lookup(input: string): string | undefined {
  const host = input.trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?]/)[0];
  const hostLike = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host);
  const base = hostLike ? host.split(".").slice(/\.(com|net|org|gen|web|biz|info|edu|av|bel|k12)\.tr$/i.test(host) ? -3 : -2).join(".") : "";
  const candidates = [fold(input), hostLike ? fold(host) : "", hostLike ? fold(host.split(".")[0]) : "", base ? fold(base) : ""];
  for (const c of candidates) {
    const hit = c && INDEX.get(c);
    if (hit) return hit;
  }
  return undefined;
}

export function siteMeta(nameOrHost: string): SiteMeta {
  const domain = lookup(nameOrHost);
  if (domain) {
    const name = SITES.find(([d]) => d === domain)![1];
    return { key: domain, name, logo: LOGO_DOMAINS.has(domain) ? `/logos/${domain}.png` : null, mono: monogram(name) };
  }
  const raw = nameOrHost.trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  return { key: fold(raw) || raw, name: raw, logo: null, mono: monogram(raw) };
}

function monogram(name: string): string {
  const letters = name.replace(/[^\p{L}\p{N}]/gu, "");
  return letters.slice(0, 1).toLocaleUpperCase("tr-TR") + letters.slice(1, 2).toLocaleLowerCase("tr-TR");
}
