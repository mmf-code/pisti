"use client";

import type { Kit, ReasonCount, ReasonId, Step } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";
import type { Phase } from "@/lib/view";
import { Icon, REASON_ICON } from "./icons";

const arrow = (
  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
    <path d="M4 2h6v6M10 2 3 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

const TONE: Record<ReasonId, string> = {
  ariza: "#a4412e",
  iade: "#84406f",
  beklenti: "#5a4c96",
  olcu: "#2b5687",
  kargo: "#2a6b72",
  fiyat: "#8a6200",
};
const QUOTES = 2;

const COLS: Record<number, string> = {
  2: "@min-[440px]:grid-cols-2",
  3: "@min-[440px]:grid-cols-2 @min-[640px]:grid-cols-3",
  4: "@min-[440px]:grid-cols-2",
  5: "@min-[440px]:grid-cols-2 @min-[640px]:grid-cols-3",
  6: "@min-[440px]:grid-cols-2 @min-[640px]:grid-cols-3",
};
const LEAD: Record<number, string> = { 3: "@min-[440px]:row-span-2 @min-[640px]:row-span-1", 5: "@min-[440px]:row-span-2" };

const lowOf = (r: ReasonCount) => r.lowStar?.count ?? 0;
const named = (r: ReasonCount) => r.count + lowOf(r);

export function SignalsStrip({ kit, step, phase }: { kit: Kit; step: Step | undefined; phase: Phase }) {
  if (!step) return null;
  const s = kit.signals;
  if (!s) {
    return (
      <section aria-label="İade ve şikâyet sinyali" className="flex-none rounded-[14px] border border-rule bg-sheet px-4 py-2.5 text-[0.82rem] text-ink-2 sm:px-5">
        {phase === "waiting" ? "Yorumlar iade ve şikâyet nedenlerine göre sayılıyor." : `İade ve şikâyet sinyali sayılamadı${step.note ? `: ${step.note}` : "."}`}
      </section>
    );
  }
  const lowStarRead = s.reasons[0]?.lowStar?.of ?? 0;
  const shown = s.reasons.filter((r) => named(r) > 0).sort((a, b) => named(b) - named(a));
  const quiet = s.reasons.filter((r) => named(r) === 0);
  const max = Math.max(1, ...shown.map(named));
  return (
    <section aria-labelledby="signals-title" className="flex-none rounded-[14px] border border-rule bg-sheet">
      <div className="flex items-center gap-x-3 border-b border-rule px-4 py-2 sm:px-5">
        <h2 id="signals-title" className="flex items-center gap-1.5 text-[0.9rem] font-bold">
          <Icon name="return" className="h-[17px] w-[17px] text-complaint" />
          İade ve şikâyet nedenleri
        </h2>
        <span
          className="num ml-auto text-[0.78rem] text-ink-3"
          title={`Satış verisi değil. ${lowStarRead ? `Sırayla okunan ${s.reviewCount} yorum ve ayrıca okunan düşük puanlı ${lowStarRead} yorum içinde bu nedeni ananları gösterir.` : `${s.reviewCount} yorumdan kaçının bu nedeni andığını gösterir.`}`}
        >
          {lowStarRead ? `${s.reviewCount} + ${lowStarRead} düşük puanlı yorumda sayıldı` : `${s.reviewCount} yorumda sayıldı`}
        </span>
      </div>
      <div className="@container px-4 py-3 sm:px-5">
        {shown.length === 0 ? (
          <p className="text-[0.84rem] text-ink-3">Yorumlarda iade ya da şikâyet nedeni öne çıkmadı.</p>
        ) : (
          <ul aria-label="Nedenler" className={`grid grid-cols-1 gap-2 ${COLS[shown.length] ?? ""}`}>
            {shown.map((r, i) => {
              const tone = TONE[r.id] ?? "var(--complaint)";
              const lead = i === 0 ? LEAD[shown.length] : undefined;
              return (
                <li key={r.id} className={`min-w-0 rounded-[10px] px-3 pt-2.5 pb-3 ${lead ?? ""}`} style={{ background: `color-mix(in oklab, ${tone} 12%, var(--sheet))` }}>
                  <p className="flex items-center gap-1.5 text-[0.86rem] font-semibold">
                    <span className="flex-none" style={{ color: tone }}>
                      <Icon name={REASON_ICON[r.id] ?? "dot"} className="h-4 w-4" />
                    </span>
                    <span className="truncate">{r.label}</span>
                    <span className="num ml-auto text-[0.95rem] font-bold" title={r.phrase}>
                      {named(r)}
                    </span>
                  </p>
                  <span className="mt-1.5 block h-[3px] overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${tone} 26%, var(--sheet))` }} aria-hidden>
                    <span className="block h-full rounded-full" style={{ width: `${(named(r) / max) * 100}%`, background: tone }} />
                  </span>
                  {lowStarRead > 0 && (
                    <p className="num mt-1 text-[0.74rem] text-ink-2">
                      {r.count} + {lowOf(r)} düşük puanlı yorumda
                    </p>
                  )}
                  {r.quotes.length > 0 && (
                    <ul className="mt-2 space-y-1 text-[0.8rem] leading-[1.45]">
                      {r.quotes.slice(0, lead ? QUOTES + 1 : QUOTES).map((q) => (
                        <li key={q.textId}>
                          <q>{q.quote}</q>{" "}
                          <a
                            href={q.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[0.72rem] whitespace-nowrap text-ink-2 underline decoration-rule-strong underline-offset-2 hover:text-ink"
                          >
                            {siteMeta(q.site).name}
                            {arrow}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {shown.length > 0 && quiet.length > 0 && (
          <p className="mt-2 text-[0.78rem] text-ink-3">Hiçbir yorumda geçmeyen: {quiet.map((r) => r.label).join(", ")}.</p>
        )}
      </div>
    </section>
  );
}
