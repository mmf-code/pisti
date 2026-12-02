"use client";

import { useState } from "react";
import type { Kit, ReasonId, Step } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";
import type { Phase } from "@/lib/view";
import { Icon, REASON_ICON } from "./icons";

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
  const ranked = [...s.reasons].sort((a, b) => named(b) - named(a));
  const max = Math.max(1, ...s.reasons.map(named));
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
      <div className="grid gap-x-5 gap-y-3 px-4 py-3 sm:grid-cols-[minmax(200px,250px)_minmax(0,1fr)] sm:px-5">
        <div role="group" aria-label="Nedenler" className="grid grid-cols-2 gap-x-3 gap-y-0.5 self-start sm:grid-cols-1">
          {ranked.map((r) => {
            const on = r.id === cur.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPick(r.id)}
                className={`-mx-2 grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-[8px] px-2 py-1.5 text-left text-[0.84rem] transition-[background-color,box-shadow] duration-150 ${
                  on ? "bg-paper shadow-[inset_0_0_0_1.5px_var(--ink)]" : "hover:bg-paper"
                } ${named(r) === 0 ? "text-ink-3" : ""}`}
              >
                <Icon name={REASON_ICON[r.id] ?? "dot"} className={`h-4 w-4 ${named(r) && on ? "text-complaint" : ""}`} />
                <span className={`truncate ${on ? "font-semibold" : "font-medium"}`}>{r.label}</span>
                <span className="num text-[0.8rem] font-semibold">{named(r)}</span>
                <span className="col-start-2 col-end-4 block h-[3px] overflow-hidden rounded-full bg-rule" aria-hidden>
                  <span
                    className={`block h-full rounded-full transition-[width] duration-300 ${on ? "bg-complaint" : "bg-ink-3"}`}
                    style={{ width: `${(named(r) / max) * 100}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>
        <div aria-live="polite" className="min-w-0 border-rule text-[0.84rem] leading-[1.5] max-sm:border-t max-sm:pt-3 sm:border-l sm:pl-5">
          <p className="flex items-center gap-1.5 font-semibold">
            <Icon name={REASON_ICON[cur.id] ?? "dot"} className="h-4 w-4 text-complaint" />
            {cur.phrase}
          </p>
          {cur.quotes.length ? (
            <ul className="mt-2 space-y-1.5">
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
            <p className="mt-1 text-ink-3">Bu nedeni anan yorum yok.</p>
          )}
        </div>
      </div>
    </section>
  );
}
