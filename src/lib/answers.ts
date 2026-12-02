import type { Insight, Kit, StepId } from "./kit";
import { fmtTL } from "./market";
import { fixesOf, marketView, stepPhase, verdictOf, type MarketView, type Phase } from "./view";

export type AnswerRow = {
  label: string;
  text: string;
  pending?: boolean;
};

export type Answer = {
  n: 1 | 2 | 3;
  question: string;
  state: "waiting" | "ready" | "missing";
  rows: AnswerRow[];
  note?: string;
};

export const CASE_QUESTIONS = [
  "Ürününüz piyasada nerede duruyor, fiyatı ve stoku başka sitelerde nasıl?",
  "Müşteri bu üründe neyi önemsiyor, neden vazgeçiyor?",
  "Bu içgörüyle ürün sayfanız nasıl daha çok satar?",
] as const;

const int = (n: number) => n.toLocaleString("tr-TR");

export type StockView = {
  total: number;
  inStock: number;
  out: number;
  unknown: number;
  own: boolean | null;
};

export function stockView(kit: Kit): StockView {
  const others = kit.offers.filter((o) => !o.isSource && !o.outlier && o.price != null);
  return {
    total: others.length,
    inStock: others.filter((o) => o.inStock === true).length,
    out: others.filter((o) => o.inStock === false).length,
    unknown: others.filter((o) => o.inStock == null).length,
    own: kit.offers.find((o) => o.isSource)?.inStock ?? null,
  };
}

export function stockText(s: StockView): string {
  const own = s.own === true ? "Siz stoktasınız." : s.own === false ? "Sizde tükenmiş." : "";
  let rest: string;
  if (s.total === 0) rest = own ? "" : "Stok bilgisi okunamadı.";
  else if (s.total === 1) rest = `Diğer teklif${s.inStock ? " stokta" : s.out ? " tükenmiş" : "in stoku okunamadı"}.`;
  else if (s.unknown === s.total) rest = `Diğer ${s.total} teklifin stoku okunamadı.`;
  else if (s.inStock === s.total) rest = `Diğer ${s.total} teklifin hepsi stokta.`;
  else if (s.out === s.total) rest = `Diğer ${s.total} teklifin hepsi tükenmiş.`;
  else {
    const parts = [
      s.inStock ? `${s.inStock} tanesi stokta` : "",
      s.out ? `${s.out} tanesi tükenmiş` : "",
      s.unknown ? `${s.unknown} tanesinin stoku okunamadı` : "",
    ].filter(Boolean);
    rest = `Diğer ${s.total} tekliften ${parts.join(", ")}.`;
  }
  return [own, rest].filter(Boolean).join(" ");
}

export function priceText(m: MarketView): string {
  const d = m.deltaPct;
  const own = m.sourcePrice != null ? fmtTL(m.sourcePrice) : "";
  const vs = d == null || d === 0 ? "ortanca seviyesinde" : `ortancanın %${Math.abs(d)} ${d > 0 ? "üstünde" : "altında"}`;
  switch (verdictOf(m)) {
    case "unread":
      return `Sayfanızda fiyat okunamadı.${m.cheapest ? ` En ucuz teklif ${m.cheapest.platform}, ${fmtTL(m.cheapest.price)}.` : ""}`;
    case "alone":
      return `Fiyatınız ${own}. Pazarda karşılaştırılacak fiyat bulunamadı.`;
    case "cheapest":
      return `Fiyatınız ${own}, en ucuz sizsiniz${d != null && d < 0 ? `: ${vs}` : ""}.`;
    case "tied":
      return `Fiyatınız ${own}, en ucuz fiyat sizde. ${m.sameCount} teklif aynı fiyatta.`;
    case "above":
      return `Fiyatınız ${own}, ${vs}. ${
        m.cheaperCount === m.keptCount && m.keptCount > 1 ? `${m.keptCount} teklifin hepsi` : `${m.keptCount} tekliften ${m.cheaperCount} tanesi`
      } sizden ucuz.`;
  }
}

function phaseOf(kit: Kit, id: StepId, live: boolean): Phase {
  return stepPhase(kit.steps.find((s) => s.id === id), live);
}

function marketAnswer(kit: Kit, live: boolean): Answer {
  const base = { n: 1 as const, question: CASE_QUESTIONS[0] };
  const m = marketView(kit);
  if (!m) {
    const failed = kit.steps.find((s) => s.id === "discover")?.status === "failed";
    const phase = failed ? "failed" : phaseOf(kit, "sources", live);
    const note =
      phase === "waiting" ? "Aynı ürün pazaryerlerinde aranıyor." : phase === "done" ? "Pazaryerlerinde bu ürün için fiyat bulunamadı." : "Pazar okunamadı.";
    return { ...base, state: phase === "waiting" ? "waiting" : "missing", rows: [], note };
  }
  return {
    ...base,
    state: "ready",
    rows: [
      { label: "Fiyat", text: priceText(m) },
      { label: "Stok", text: stockText(stockView(kit)) },
    ],
  };
}

export function topInsight(list: Insight[] | undefined): Insight | undefined {
  let best: Insight | undefined;
  for (const x of list ?? []) if (!best || x.mentions > best.mentions) best = x;
  return best;
}

function voiceAnswer(kit: Kit, live: boolean): Answer {
  const base = { n: 2 as const, question: CASE_QUESTIONS[1] };
  const v = kit.voice;
  if (!v) {
    const phase = phaseOf(kit, "analysis", live);
    return { ...base, state: phase === "waiting" ? "waiting" : "missing", rows: [], note: phase === "waiting" ? "Müşteri yorumları ve soruları okunuyor." : "Müşteri sesi çıkarılamadı." };
  }
  const praised = topInsight(v.praised);
  const complaint = topInsight(v.complaints);
  const asked = topInsight(v.questions);
  if (!praised && !complaint && !asked) return { ...base, state: "missing", rows: [], note: "Bu ürün için okunabilir yorum bulunamadı." };

  const cares = [
    praised ? `${praised.title}: ${int(praised.mentions)} yorumda övülüyor.` : "",
    asked ? `En çok sorulan: ${asked.title}.` : "",
  ].filter(Boolean);

  const reasons = kit.signals?.reasons ?? [];
  const reason = reasons.reduce<(typeof reasons)[number] | undefined>((best, r) => (r.count > 0 && (!best || r.count > best.count) ? r : best), undefined);
  const leaves = [
    complaint ? `${complaint.title}: ${int(complaint.mentions)} yorumda.` : "Öne çıkan bir şikâyet yok.",
    reason ? `En sık neden, ${reason.phrase}.` : "",
  ].filter(Boolean);

  return {
    ...base,
    state: "ready",
    rows: [
      { label: "Önemsiyor", text: cares.join(" ") || "Öne çıkan bir övgü ya da soru yok." },
      { label: "Şikâyet", text: leaves.join(" ") },
    ],
  };
}

function listTr(xs: string[]): string {
  return xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ve ${xs[xs.length - 1]}`;
}

function pageAnswer(kit: Kit, live: boolean): Answer {
  const base = { n: 3 as const, question: CASE_QUESTIONS[2] };
  const fixes = fixesOf(kit);
  const hasFixStep = kit.steps.some((s) => s.id === "fixes");
  const rows: AnswerRow[] = [];

  if (fixes?.items.length) {
    const first = fixes.items[0];
    const gap = fixes.pageRead && first.onPage === null ? ", sayfanızda bulunamadı" : "";
    rows.push({ label: "Sayfa", text: `${fixes.items.length} değişiklik öneriliyor. İlki: ${first.topic}${gap}.` });
  } else if (fixes) {
    rows.push({ label: "Sayfa", text: "Müşteri sesinden sayfanıza eklenecek bir değişiklik çıkmadı." });
  } else if (hasFixStep) {
    const phase = phaseOf(kit, "fixes", live);
    rows.push(phase === "waiting" ? { label: "Sayfa", text: "Sayfanız müşteri sesiyle karşılaştırılıyor.", pending: true } : { label: "Sayfa", text: "Sayfa karşılaştırması yapılamadı." });
  }

  const ready = [kit.copy ? "başlık ve açıklama" : "", kit.media.image.status === "done" ? "kullanım sahnesi" : "", kit.media.video.status === "done" ? "video" : ""].filter(Boolean);
  if (ready.length) {
    const text = `${listTr(ready)} hazır.`;
    rows.push({ label: "İçerik", text: text[0].toLocaleUpperCase("tr-TR") + text.slice(1) });
  } else if (live) {
    rows.push({ label: "İçerik", text: "Başlık, açıklama ve görsel hazırlanıyor.", pending: true });
  }

  if (rows.some((r) => !r.pending)) return { ...base, state: "ready", rows };
  if (rows.length) return { ...base, state: "waiting", rows: [], note: "Sayfa önerileri müşteri sesinden sonra yazılır." };
  return { ...base, state: "missing", rows: [], note: "Sayfa önerisi çıkarılamadı." };
}

export function caseAnswers(kit: Kit, live: boolean): [Answer, Answer, Answer] {
  return [marketAnswer(kit, live), voiceAnswer(kit, live), pageAnswer(kit, live)];
}
