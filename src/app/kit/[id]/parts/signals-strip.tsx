"use client";

import { useState } from "react";
import type { Kit, ReasonId, Step } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";
import type { Phase } from "@/lib/view";

const arrow = (
  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
    <path d="M4 2h6v6M10 2 3 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export function SignalsStrip({ kit, step, phase }: { kit: Kit; step: Step | undefined; phase: Phase }) {
  const [pick, setPick] = useState<ReasonId>("iade");
  if (!step) return null;
  const s = kit.signals;
  if (!s) {
    return (
      <section aria-label="İade ve şikâyet sinyali" className="flex-none rounded-[14px] border border-rule bg-sheet px-4 py-2.5 text-[0.82rem] text-ink-2 sm:px-5">
        {phase === "waiting" ? "Yorumlar iade ve şikâyet nedenlerine göre sayılıyor." : `İade ve şikâyet sinyali sayılamadı${step.note ? `: ${step.note}` : "."}`}
      </section>
    );
  }
  const cur = s.reasons.find((r) => r.id === pick) ?? s.reasons[0];
  const lowStarRead = s.reasons[0]?.lowStar?.of ?? 0;
  const named = (r: (typeof s.reasons)[number]) => r.count + (r.lowStar?.count ?? 0);
  return (
    <section aria-labelledby="signals-title" className="flex-none rounded-[14px] border border-rule bg-sheet">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-rule px-4 py-2 sm:px-5">
        <h2 id="signals-title" className="text-[0.9rem] font-bold">
          Neden iade, neden şikâyet
        </h2>
        <span className="text-[0.78rem] text-ink-3">
          Satış verisi değil. {lowStarRead ? `Sırayla okunan ${s.reviewCount} yorum ve ayrıca okunan düşük puanlı ${lowStarRead} yorum içinde bu nedeni ananları gösterir.` : `${s.reviewCount} yorumdan kaçının bu nedeni andığını gösterir.`}
        </span>
      </div>
      <div className="px-4 py-2.5 sm:px-5">
        <div role="group" aria-label="Nedenler" className="flex flex-wrap gap-1.5">
          {s.reasons.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={r.id === cur.id}
              onClick={() => setPick(r.id)}
              className={`btn h-[30px] min-h-0 gap-1.5 px-2.5 text-[0.8rem] ${
                r.id === cur.id ? "bg-ink text-sheet" : "border border-rule bg-sheet text-ink hover:border-ink-2"
              } ${named(r) === 0 && r.id !== cur.id ? "text-ink-3" : ""}`}
            >
              {r.label}
              <span className="num font-medium opacity-80">{named(r)}</span>
            </button>
          ))}
        </div>
        <div aria-live="polite" className="mt-2 text-[0.84rem] leading-[1.5]">
          <p className="font-semibold">{cur.phrase}</p>
          {cur.quotes.length ? (
            <ul className="mt-1 space-y-1">
              {cur.quotes.map((q) => (
                <li key={q.textId}>
                  <q className="mark">{q.quote}</q>{" "}
                  <a href={q.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-[0.75rem] whitespace-nowrap text-ink-3 underline decoration-rule-strong underline-offset-2 hover:text-ink">
                    {siteMeta(q.site).name}
                    {arrow}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-0.5 text-ink-3">Bu nedeni anan yorum yok.</p>
          )}
        </div>
      </div>
    </section>
  );
}
