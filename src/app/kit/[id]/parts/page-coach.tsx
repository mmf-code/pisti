"use client";

import { useMotionValue } from "motion/react";
import { useSyncExternalStore } from "react";
import type { Kit } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";
import type { PageFixes, Phase } from "@/lib/view";
import { AgentFace } from "./agent-face";
import { CopyButton } from "./copy-panel";
import { fmtInt, type InsightRef } from "./format";
import { Icon, iconFor } from "./icons";

type Fix = PageFixes["items"][number];

const DO_TEXT: Record<Fix["action"], Record<Fix["where"], string>> = {
  add: { title: "Başlığa ekleyin", description: "Açıklamaya ekleyin", bullet: "Madde ekleyin", faq: "SSS'ye ekleyin" },
  rewrite: { title: "Başlığı değiştirin", description: "Açıklamayı değiştirin", bullet: "Maddeyi değiştirin", faq: "SSS'yi değiştirin" },
  answer: { title: "Başlıkta cevaplayın", description: "Açıklamada cevaplayın", bullet: "Maddede cevaplayın", faq: "SSS'de cevaplayın" },
};
const DO_ICON: Record<Fix["action"], string> = { add: "plus", rewrite: "edit", answer: "chat" };
const SIGNAL_ICON = { praise: "up", complaint: "down", question: "ask" } as const;
const SIGNAL_TONE = { praise: "text-praise", complaint: "text-complaint", question: "text-question" } as const;
const SIGNAL_SAY = { praise: "Övgü", complaint: "Şikâyet", question: "Soru" } as const;

export const COACH_QUESTION = "Bu içgörüyle ürün sayfam nasıl daha çok satar? Önce hangi değişikliği yapmalıyım, neden?";

export function whyQuestion(f: Fix): string {
  return `"${f.topic.slice(0, 80)}" değişikliğini neden yapmalıyım? Müşteri ne diyor, sayfamda şu an ne yazıyor, tam olarak ne eklemeliyim?`;
}

const pasteText = (f: Fix) => (f.where === "faq" && f.question ? `${f.question}\n${f.text}` : f.text);

const arrow = (
  <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden>
    <path d="M4 2h6v6M10 2 3 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

const DONE_EVENT = "pisti:coach-done";
const memory = new Map<string, string>();
const keyOf = (kitId: string) => `pisti:coach:${kitId}`;

function readDone(kitId: string): string {
  const key = keyOf(kitId);
  if (memory.has(key)) return memory.get(key)!;
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function subscribe(onChange: () => void) {
  addEventListener("storage", onChange);
  addEventListener(DONE_EVENT, onChange);
  return () => {
    removeEventListener("storage", onChange);
    removeEventListener(DONE_EVENT, onChange);
  };
}

function useDone(kitId: string): [Set<string>, (id: string) => void] {
  const raw = useSyncExternalStore(subscribe, () => readDone(kitId), () => "");
  const done = new Set(raw.split(",").filter(Boolean));
  const toggle = (id: string) => {
    const next = new Set(done);
    if (!next.delete(id)) next.add(id);
    const value = [...next].join(",");
    memory.set(keyOf(kitId), value);
    try {
      localStorage.setItem(keyOf(kitId), value);
    } catch {
    }
    dispatchEvent(new Event(DONE_EVENT));
  };
  return [done, toggle];
}

export function PageCoach({
  kit,
  fixes,
  phase,
  askBlocked,
  onAsk,
  onHover,
}: {
  kit: Kit;
  fixes: PageFixes | undefined;
  phase: Phase | undefined;
  askBlocked: string | null;
  onAsk?: (question: string) => void;
  onHover: (r: InsightRef | null) => void;
}) {
  const [done, toggle] = useDone(kit.id);
  const gazeX = useMotionValue(0);
  const gazeY = useMotionValue(0);

  if (!fixes) {
    if (!kit.copy || phase !== "waiting") return null;
    return (
      <p className="flex-none rounded-[14px] border border-dashed border-rule-strong px-4 py-3 text-[0.88rem] text-ink-2">
        Müşteri sesi sayfanızla karşılaştırılıyor. Sayfanız için değişiklikler burada sırayla listelenecek.
      </p>
    );
  }

  const items = fixes.items;
  const reviews = kit.voice?.reviewCount ?? 0;
  const applied = items.filter((f) => done.has(f.id)).length;
  const voiceSay = reviews ? `pazaryerlerindeki ${fmtInt(reviews)} yorumdan çıkan müşteri sesiyle` : "pazaryerlerindeki müşteri sesiyle";
  const intro = !items.length
    ? `Sayfanızı ${voiceSay} karşılaştırdım. Eklenecek bir değişiklik çıkmadı.`
    : fixes.pageRead
      ? `Sayfanızı ${voiceSay} karşılaştırdım. ${items.length} değişiklik öneriyorum.`
      : `Sayfanızı okuyamadım, bu yüzden hiçbir konu için sayfanızda var ya da yok demiyorum. ${items.length} öneri ${voiceSay.replace(/yle$/, "nden")} geliyor.`;

  return (
    <section aria-labelledby="coach-title" className="flex-none rounded-[14px] border border-ink bg-sheet">
      <div className="grid grid-cols-[34px_minmax(0,1fr)] gap-x-3 border-b border-rule px-4 pt-3 pb-3">
        <span className="-ml-0.5 pt-0.5">
          <AgentFace mood="idle" gazeX={gazeX} gazeY={gazeY} nod={applied} size={34} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h2 id="coach-title" className="font-display text-[1.05rem] font-bold">
              Sayfa koçu
            </h2>
            {items.length > 0 && (
              <span className="num text-[0.78rem] text-ink-2" aria-live="polite">
                {applied}/{items.length} uygulandı
              </span>
            )}
          </div>
          <p className="mt-0.5 max-w-[62ch] text-[0.86rem] leading-[1.45] text-ink-2">{intro}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {onAsk && (
              <button
                type="button"
                disabled={Boolean(askBlocked)}
                onClick={() => onAsk(COACH_QUESTION)}
                className="btn btn-ink h-8 min-h-0 px-3 text-[0.82rem]"
              >
                Ajana sor: nereden başlamalı?
              </button>
            )}
            {items.length > 1 && <CopyButton text={items.map(pasteText).join("\n\n")} label="Bütün satırları kopyala" className="h-8" />}
            {onAsk && askBlocked && <span className="text-[0.76rem] text-ink-3">{askBlocked}</span>}
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <ol>
          {items.map((f, i) => {
            const isDone = done.has(f.id);
            const quote = f.evidence[0];
            return (
              <li
                key={f.id}
                className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2.5 border-b border-rule px-4 py-3 last:border-b-0"
                onMouseEnter={() => onHover(f.insight)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(f.insight)}
                onBlur={() => onHover(null)}
              >
                <label className="relative mt-[1px] grid h-6 w-6 cursor-pointer place-items-center" title={isDone ? "Uygulandı. Geri almak için tıklayın." : "Sayfanıza uyguladıysanız işaretleyin."}>
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => toggle(f.id)}
                    className="peer absolute inset-0 cursor-pointer appearance-none rounded-[6px] border border-rule-strong bg-white transition-colors duration-150 checked:border-ink checked:bg-ink hover:border-ink"
                    aria-label={`${i + 1}. değişiklik uygulandı: ${f.topic}`}
                  />
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="pointer-events-none relative scale-75 opacity-0 transition-[opacity,scale] duration-150 ease-[var(--ease-out)] peer-checked:scale-100 peer-checked:opacity-100">
                    <path d="m2.2 6.3 2.6 2.6 5-5.6" fill="none" stroke="var(--sheet)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </label>
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className={`flex min-w-0 items-center gap-2 font-semibold ${isDone ? "text-ink-3 line-through decoration-rule-strong" : ""}`}>
                      <span className={`shrink-0 ${SIGNAL_TONE[f.signal]}`} role="img" aria-label={SIGNAL_SAY[f.signal]} title={SIGNAL_SAY[f.signal]}>
                        <Icon name={iconFor(f.topic) === "dot" ? SIGNAL_ICON[f.signal] : iconFor(f.topic)} className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0">{f.topic}</span>
                    </p>
                    {quote && (
                      <a
                        href={quote.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={`${fmtInt(f.mentions)} yorumda geçiyor`}
                        className="num shrink-0 text-[0.78rem] text-ink-2 underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                      >
                        {fmtInt(f.mentions)} yorum
                      </a>
                    )}
                  </div>
                  {!isDone && (
                    <>
                      {quote && (
                        <p className="mt-1.5 text-[0.84rem] leading-[1.5]">
                          <span className="text-ink-2">Müşteri: </span>
                          <q className="mark">{quote.quote}</q>{" "}
                          <a href={quote.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-[0.75rem] whitespace-nowrap text-ink-3 underline decoration-rule-strong underline-offset-2 hover:text-ink">
                            {siteMeta(quote.site).name}
                            {arrow}
                          </a>
                        </p>
                      )}
                      {fixes.pageRead && (
                        <p className="mt-1 text-[0.84rem] leading-[1.5] text-ink-2">
                          {f.onPage ? (
                            <>
                              Sayfanız: <q className="text-ink">{f.onPage}</q>
                            </>
                          ) : (
                            <span className="font-semibold text-complaint">Sayfanızda yok</span>
                          )}
                        </p>
                      )}
                      <p className="mt-2 rounded-[9px] border border-rule bg-white px-3 py-2 text-[0.88rem] leading-[1.5]">
                        <span className="mr-1 inline-flex items-center gap-1 align-[-0.15em] font-semibold">
                          <Icon name={DO_ICON[f.action]} className="h-3.5 w-3.5" />
                          {DO_TEXT[f.action][f.where]}:
                        </span>
                        {f.where === "faq" && f.question ? `${f.question} ${f.text}` : f.text}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <CopyButton text={pasteText(f)} label="Satırı kopyala" />
                        {onAsk && (
                          <button
                            type="button"
                            disabled={Boolean(askBlocked)}
                            title={askBlocked ?? undefined}
                            onClick={() => onAsk(whyQuestion(f))}
                            className="h-7 shrink-0 rounded-[7px] border border-rule-strong bg-sheet px-2.5 text-[0.78rem] font-semibold text-ink-2 transition-colors duration-150 hover:border-ink-2 hover:text-ink active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Neden bu? Ajana sor
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
