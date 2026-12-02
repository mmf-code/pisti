"use client";

import type { Answer } from "@/lib/answers";

export function AnswersStrip({
  answers,
  layout,
  onGo,
  active,
}: {
  answers: Answer[];
  layout: "strip" | "stack";
  onGo?: (n: Answer["n"]) => void;
  active?: Answer["n"] | null;
}) {
  const strip = layout === "strip";
  return (
    <ol
      aria-label="Üç soru, üç cevap"
      className={strip ? "grid flex-none grid-cols-1 border-b border-rule-strong bg-sheet min-[1100px]:grid-cols-3" : "divide-y divide-rule border-y border-rule"}
    >
      {answers.map((a) => {
        const body = <Cell a={a} strip={strip} />;
        return (
          <li key={a.n} className={strip ? "min-w-0 border-rule max-[1099px]:[&+&]:border-t min-[1100px]:[&+&]:border-l" : "min-w-0"}>
            {onGo ? (
              <button
                type="button"
                onClick={() => onGo(a.n)}
                aria-current={active === a.n ? "true" : undefined}
                className="group block h-full w-full rounded-none text-left outline-offset-[-3px] transition-colors duration-150 hover:bg-paper active:bg-[#e6eae4] aria-[current=true]:bg-paper"
              >
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}

const SHORT: Record<number, string> = { 1: "Pazardaki yeriniz", 2: "Müşteri ne diyor", 3: "Sayfanız için" };

function Cell({ a, strip }: { a: Answer; strip: boolean }) {
  return (
    <div className={`grid grid-cols-[1.6rem_minmax(0,1fr)] gap-x-2 ${strip ? "px-4 py-2 sm:px-5" : "py-3"}`}>
      <span aria-hidden className={`num font-display leading-none font-bold ${strip ? "pt-0.5 text-[1.45rem]" : "pt-0.5 text-[1.3rem]"} ${a.state === "ready" ? "text-ink" : "text-rule-strong"}`}>
        {a.n}
      </span>
      <div className="min-w-0">
        {strip ? (
          <p className="text-[0.82rem] leading-[1.3] font-semibold">
            <span className="sr-only">Soru {a.n}: {a.question} </span>
            <span aria-hidden>{SHORT[a.n] ?? a.question}</span>
          </p>
        ) : (
          <p className="text-[0.78rem] leading-[1.35] text-ink-2">
            <span className="sr-only">Soru {a.n}: </span>
            {a.question}
          </p>
        )}
        {a.state === "ready" ? (
          <dl className={`mt-0.5 space-y-0.5 text-[0.84rem] leading-[1.4] ${strip ? "" : "arrive"}`}>
            {a.rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-1.5">
                <dt className="font-semibold text-ink-2">{r.label}</dt>
                <dd className={`${r.pending ? "text-ink-3" : "text-ink"} ${strip ? "truncate" : ""}`} title={strip ? r.text : undefined}>
                  {r.text}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-1 flex items-baseline gap-2 text-[0.84rem] leading-[1.4] text-ink-3">
            {a.state === "waiting" && <span aria-hidden className="relative top-[-1px] h-2 w-2 flex-none animate-pulse rounded-full bg-rule-strong motion-reduce:animate-none" />}
            {a.note}
          </p>
        )}
      </div>
    </div>
  );
}
