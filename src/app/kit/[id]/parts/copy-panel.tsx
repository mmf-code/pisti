"use client";

import { useState } from "react";
import type { Kit, Step } from "@/lib/kit";
import { fmtTL } from "@/lib/market";
import { fixesOf, type MarketView, type PageFixes, type Phase } from "@/lib/view";
import { fmtInt, host, type InsightRef } from "./format";
import { Icon, iconFor } from "./icons";

function CopyButton({ text, label, className = "" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  const say = state === "ok" ? "Kopyalandı" : state === "fail" ? "Kopyalanamadı" : (label ?? "Kopyala");
  return (
    <button
      type="button"
      title={say}
      aria-label={say}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("ok");
        } catch {
          setState("fail");
        }
        setTimeout(() => setState("idle"), 1500);
      }}
      className={`inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-[7px] border text-[0.78rem] font-semibold transition-colors duration-150 active:scale-[0.97] ${
        label ? "px-2.5" : "w-7"
      } ${state === "ok" ? "border-praise text-praise" : state === "fail" ? "border-complaint text-complaint" : "border-rule-strong bg-sheet text-ink-2 hover:border-ink-2 hover:text-ink"} ${className}`}
    >
      <Icon name={state === "ok" ? "check" : "copy"} className="h-[15px] w-[15px]" />
      {label && <span aria-hidden>{say}</span>}
    </button>
  );
}

export function CopyPanel({
  kit,
  step,
  phase,
  fixesPhase,
  market,
  onHover,
}: {
  kit: Kit;
  step: Step;
  phase: Phase;
  fixesPhase?: Phase;
  market: MarketView | null;
  onHover: (r: InsightRef | null) => void;
}) {
  const p = kit.product;
  const c = kit.copy;
  const fixes = fixesOf(kit);

  return (
    <>
      {fixes && fixes.items.length > 0 ? (
        <FixList fixes={fixes} onHover={onHover} />
      ) : (
        !fixes &&
        c &&
        fixesPhase === "waiting" && (
          <p className="flex-none rounded-[14px] border border-dashed border-rule-strong px-4 py-3 text-[0.88rem] text-ink-2">
            Sayfanız müşteri sesiyle karşılaştırılıyor.
          </p>
        )
      )}
      <div className="flex flex-col gap-4 rounded-[14px] border border-rule bg-sheet px-5 py-4">
        {c ? (
          <>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[clamp(1.35rem,1.9vw,1.6rem)] leading-[1.2] font-bold tracking-[-0.02em]">{c.title}</h1>
                {p && (
                  <p className="mt-1.5 text-[0.82rem] text-ink-2">
                    Sitede şu an: <span className="text-ink">{p.name}</span>{" "}
                    <a href={kit.inputUrl} target="_blank" rel="noreferrer" className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
                      {host(kit.inputUrl)}
                    </a>
                  </p>
                )}
              </div>
              <CopyButton text={c.title} />
            </div>
            {c.shortDescription && (
              <div className="flex items-start gap-3">
                <p className="min-w-0 flex-1 text-[0.95rem] leading-relaxed text-ink-2">{c.shortDescription}</p>
                <CopyButton text={c.shortDescription} />
              </div>
            )}
            <details className="group rounded-[10px] border border-rule bg-sheet">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-[0.88rem] font-semibold [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <Icon name="list" className="h-4 w-4 text-ink-2" />
                  {c.faq.question ? "Maddeler ve SSS" : "Maddeler"}
                </span>
                <svg width="12" height="12" viewBox="0 0 12 12" className="transition-transform duration-200 group-open:rotate-180" aria-hidden>
                  <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </summary>
              <div className="border-t border-rule px-3.5 pt-3 pb-3.5 text-[0.92rem]">
                <ul className="space-y-1.5">
                  {c.bullets.map((b, i) => (
                    <li key={i} className="grid grid-cols-[0.9rem_1fr]">
                      <span aria-hidden className="text-ink-3">
                        –
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                {c.faq.question && (
                  <>
                    <p className="mt-3 font-semibold">{c.faq.question}</p>
                    <p className="mt-0.5 text-ink-2">{c.faq.answer}</p>
                  </>
                )}
                <CopyButton
                  className="mt-3"
                  label="Hepsini kopyala"
                  text={[c.title, c.shortDescription, c.bullets.map((b) => `- ${b}`).join("\n"), c.faq.question && `${c.faq.question}\n${c.faq.answer}`]
                    .filter(Boolean)
                    .join("\n\n")}
                />
              </div>
            </details>
          </>
        ) : (
          <div className="rounded-[10px] border border-dashed border-rule-strong px-4 py-5 text-[0.93rem] text-ink-2">
            {phase !== "waiting"
              ? `Sayfa metni yazılamadı${step.note ? `: ${step.note}` : "."}`
              : p
                ? "Müşteri sesine göre sayfanız için başlık ve açıklama yazılıyor."
                : "Ürün sayfanız okunuyor."}
          </div>
        )}

        {p && <MetaRow kit={kit} market={market} />}
      </div>
    </>
  );
}

function MetaRow({ kit, market }: { kit: Kit; market: MarketView | null }) {
  const p = kit.product!;
  const src = kit.offers.find((o) => o.isSource);
  const d = market?.deltaPct;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-rule pt-3">
      {market?.sourcePrice != null ? (
        <span className="num rounded-[6px] bg-marker px-1.5 font-display text-[1.35rem] font-bold tracking-[-0.02em]">{fmtTL(market.sourcePrice)}</span>
      ) : market ? (
        <span className="text-[0.88rem] text-ink-2">Sayfanızda fiyat okunamadı</span>
      ) : null}
      {d != null && d !== 0 && (
        <span className={`text-[0.85rem] font-semibold ${d > 0 ? "text-complaint" : "text-praise"}`}>
          Ortancanın %{Math.abs(d)} {d > 0 ? "üstünde" : "altında"}
        </span>
      )}
      {src && src.inStock != null && (
        <span className={`text-[0.85rem] font-semibold ${src.inStock ? "text-praise" : "text-ink-3"}`}>{src.inStock ? "Stokta" : "Stokta yok"}</span>
      )}
      {p.rating != null && p.rating > 0 && (
        <span className="num flex items-center gap-1 text-[0.85rem] text-ink-2">
          <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden>
            <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor" />
          </svg>
          <b className="text-ink">{String(p.rating).replace(".", ",")}</b>
          {p.ratingCount ? `${fmtInt(p.ratingCount)} değerlendirme` : ""}
        </span>
      )}
    </div>
  );
}

type Fix = PageFixes["items"][number];
const DO_TEXT: Record<Fix["action"], Record<Fix["where"], string>> = {
  add: { title: "Başlığa ekleyin", description: "Açıklamaya ekleyin", bullet: "Madde ekleyin", faq: "SSS'ye ekleyin" },
  rewrite: { title: "Başlığı değiştirin", description: "Açıklamayı değiştirin", bullet: "Maddeyi değiştirin", faq: "SSS'yi değiştirin" },
  answer: { title: "Başlıkta cevaplayın", description: "Açıklamada cevaplayın", bullet: "Maddede cevaplayın", faq: "SSS'de cevaplayın" },
};
const DO_ICON: Record<Fix["action"], string> = { add: "plus", rewrite: "edit", answer: "chat" };
const SIGNAL_ICON = { praise: "up", complaint: "down", question: "ask" } as const;
const SIGNAL_TONE = { praise: "text-praise", complaint: "text-complaint", question: "text-question" } as const;

function FixList({ fixes, onHover }: { fixes: PageFixes; onHover: (r: InsightRef | null) => void }) {
  const all = fixes.items.map((f) => (f.where === "faq" && f.question ? `${f.question}\n${f.text}` : f.text)).join("\n\n");
  return (
    <section aria-labelledby="fixes-title" className="flex-none rounded-[14px] border border-ink bg-sheet">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-2.5">
        <h2 id="fixes-title" className="font-display text-[1.05rem] font-bold">
          Sayfanız için {fixes.items.length} değişiklik
        </h2>
        <CopyButton text={all} label="Tümünü kopyala" />
      </div>
      {!fixes.pageRead && <p className="border-b border-rule px-4 py-2 text-[0.82rem] text-ink-2">Sayfanız okunamadı, karşılaştırma yapılmadı.</p>}
      <ol>
        {fixes.items.map((f) => (
          <li
            key={f.id}
            className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-2.5 border-b border-rule px-4 py-3 last:border-b-0"
            onMouseEnter={() => onHover(f.insight)}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover(f.insight)}
            onBlur={() => onHover(null)}
          >
            <span className={`mt-[2px] ${SIGNAL_TONE[f.signal]}`}>
              <Icon name={iconFor(f.topic) === "dot" ? SIGNAL_ICON[f.signal] : iconFor(f.topic)} className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-semibold">{f.topic}</p>
                {f.evidence[0] && (
                  <a
                    href={f.evidence[0].sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={`${f.mentions} yorumda geçiyor`}
                    className="num shrink-0 text-[0.78rem] text-ink-2 underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                  >
                    {f.mentions} yorum
                  </a>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8rem]">
                <span className="inline-flex items-center gap-1 rounded-[6px] bg-paper px-1.5 py-[1px] font-semibold text-ink">
                  <Icon name={DO_ICON[f.action]} className="h-3.5 w-3.5" />
                  {DO_TEXT[f.action][f.where]}
                </span>
                {fixes.pageRead &&
                  (f.onPage ? (
                    <span className="min-w-0 text-ink-2">
                      Sayfanızda: <q className="text-ink">{f.onPage}</q>
                    </span>
                  ) : (
                    <span className="font-semibold text-complaint">Sayfanızda yok</span>
                  ))}
              </p>
              <div className="mt-1.5 flex items-start gap-2">
                <p className="min-w-0 flex-1 text-[0.88rem]">{f.where === "faq" && f.question ? <><b className="font-semibold">{f.question}</b> {f.text}</> : f.text}</p>
                <CopyButton text={f.where === "faq" && f.question ? `${f.question}\n${f.text}` : f.text} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
