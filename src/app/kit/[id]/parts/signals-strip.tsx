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
  return (
    <section aria-labelledby="signals-title" className="flex-none rounded-[14px] border border-rule bg-sheet">
      <div className="flex items-center gap-x-3 border-b border-rule px-4 py-2 sm:px-5">
        <h2 id="signals-title" className="flex items-center gap-1.5 text-[0.9rem] font-bold">
          <Icon name="return" className="h-[17px] w-[17px] text-complaint" />
          İade ve şikâyet nedenleri
        </h2>
        <span className="num ml-auto text-[0.78rem] text-ink-3" title="Satış verisi değil. Sayılar, okunan yorumlardan kaçının bu nedeni andığını gösterir.">
          {s.reviewCount} yorumda sayıldı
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
              } ${r.count === 0 && r.id !== cur.id ? "text-ink-3" : ""}`}
            >
              <Icon name={REASON_ICON[r.id] ?? "dot"} className="h-[15px] w-[15px]" />
              {r.label}
              <span className="num font-medium opacity-80">{r.count}</span>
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
