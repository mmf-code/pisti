import type { Kit, Offer } from "./kit";

export function fmtTL(n: number): string {
  const frac = Math.round(n * 100) % 100 !== 0;
  return `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: frac ? 2 : 0, maximumFractionDigits: 2 }).format(n)} TL`;
}

export function computeMarket(offers: Offer[], fetchedSites: number): Kit["market"] {
  const priced = offers.filter((o) => typeof o.price === "number" && o.price > 0);
  if (!priced.length) return undefined;
  const all = priced.map((o) => o.price!).sort((a, b) => a - b);
  const rawMedian = all[Math.floor(all.length / 2)];
  for (const o of priced) o.outlier = !o.isSource && (o.price! > rawMedian * 1.4 || o.price! < rawMedian * 0.6);

  const kept = priced.filter((o) => !o.outlier).map((o) => o.price!).sort((a, b) => a - b);
  const min = kept[0];
  const max = kept[kept.length - 1];
  const mid = Math.floor(kept.length / 2);
  const median = kept.length % 2 ? kept[mid] : (kept[mid - 1] + kept[mid]) / 2;
  const sourcePrice = offers.find((o) => o.isSource)?.price ?? null;
  const outliers = priced.length - kept.length;

  const parts: string[] = [];
  if (sourcePrice != null) {
    const rank = kept.filter((p) => p < sourcePrice).length + 1;
    const vsMedian = Math.round(((sourcePrice - median) / median) * 100);
    parts.push(`Bu linkteki fiyat ${fmtTL(sourcePrice)}.`);
    parts.push(rank === 1 ? `Okunan ${kept.length} teklifin en ucuzu.` : `Okunan ${kept.length} teklif içinde en ucuz ${rank}. teklif.`);
    if (vsMedian !== 0) parts.push(`Ortanca fiyatın %${Math.abs(vsMedian)} ${vsMedian < 0 ? "altında" : "üstünde"}.`);
  } else {
    parts.push(`Bu linkte fiyat okunamadı. Diğer sitelerden ${kept.length} teklif okundu.`);
  }
  parts.push(`Piyasa aralığı ${fmtTL(min)} ile ${fmtTL(max)}, ortanca ${fmtTL(median)}.`);
  if (outliers) parts.push(`${outliers} teklif ortancadan çok uzak olduğu için hesaba katılmadı.`);

  return {
    min,
    max,
    median,
    sourcePrice,
    positionPct: sourcePrice != null && max > min ? Math.round(((sourcePrice - min) / (max - min)) * 100) : null,
    siteCount: fetchedSites,
    summary: parts.join(" "),
  };
}
