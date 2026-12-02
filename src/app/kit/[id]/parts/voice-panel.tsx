"use client";

import { motion, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef } from "react";
import type { Insight, Kit, Step } from "@/lib/kit";
import { splitByAbout } from "@/lib/review-about";
import { siteMeta } from "@/lib/site-logos";
import { platformOf, type Phase } from "@/lib/view";
import { fmtInt, type InsightRef } from "./format";
import { Icon, iconFor, SiteLogo } from "./icons";

const EASE = [0.23, 1, 0.32, 1] as const;

type Group = InsightRef["group"];
const COLS: { group: Group; title: string; icon: string; tone: string; bar: string; unit: string; empty: string; emptyHere: string }[] = [
  { group: "praised", title: "Övülen", icon: "up", tone: "text-praise", bar: "bg-praise", unit: "yorum", empty: "Övülen bir özellik çıkmadı.", emptyHere: "Bu siteden övülen bir konu çıkmadı." },
  { group: "complaints", title: "Şikâyet", icon: "down", tone: "text-complaint", bar: "bg-complaint", unit: "yorum", empty: "Şikâyet çıkmadı.", emptyHere: "Bu siteden şikâyet çıkmadı." },
  { group: "questions", title: "Sorulan", icon: "ask", tone: "text-question", bar: "bg-question", unit: "kez", empty: "Soru çıkmadı.", emptyHere: "Bu siteden soru çıkmadı." },
];

const sum = (list: { ins: Insight }[]) => list.reduce((n, { ins }) => n + ins.mentions, 0);

const arrow = (
  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
    <path d="M4 2h6v6M10 2 3 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export function VoicePanel({
  kit,
  step,
  phase,
  selected,
  onSelect,
  highlight,
  actions,
}: {
  kit: Kit;
  step: Step;
  phase: Phase;
  selected: string | null;
  onSelect: (siteKey: string | null) => void;
  highlight: InsightRef | null;
  actions?: React.ReactNode;
}) {
  const v = kit.voice;
  const waiting = phase === "waiting";
  const fromSite = (i: Insight) => i.evidence.filter((e) => siteMeta(e.site).key === selected);
  const quotesHere = v && selected ? [...v.praised, ...v.complaints, ...v.questions].reduce((n, i) => n + fromSite(i).length, 0) : 0;
  const offer = selected ? kit.offers.find((o) => siteMeta(platformOf(o).platform).key === selected) : undefined;
  const firstQuote = v && selected ? [...v.praised, ...v.complaints, ...v.questions].flatMap(fromSite)[0] : undefined;
  const siteUrl = offer?.url ?? firstQuote?.sourceUrl;
  const site = selected ? siteMeta(offer ? platformOf(offer).platform : (firstQuote?.site ?? selected)) : null;

  return (
    <section aria-label="Müşteri sesi" className="flex min-h-0 flex-1 flex-col rounded-[14px] border border-rule bg-sheet">
      <div className="flex min-h-12 flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-rule px-4 py-2.5 text-[0.82rem] text-ink-2 sm:px-5">
        {site ? (
          <>
            <SiteLogo logo={site.logo} mono={site.mono} />
            <b className="text-[0.9rem] text-ink">{site.name}</b>
            <span>{quotesHere ? `Bu siteden ${quotesHere} alıntı` : "Bu siteden alıntı yok"}</span>
            <span className="flex gap-2 max-sm:basis-full sm:ml-auto">
              {siteUrl && (
                <a href={siteUrl} target="_blank" rel="noreferrer" className="btn h-[30px] min-h-0 gap-1.5 bg-ink px-3 text-[0.8rem] text-sheet hover:bg-[#2b3530]">
                  Siteye git {arrow}
                </a>
              )}
              <button type="button" onClick={() => onSelect(null)} className="btn h-[30px] min-h-0 gap-1.5 border border-rule-strong bg-sheet px-3 text-[0.8rem] hover:border-ink-2">
                <Icon name="return" className="h-[15px] w-[15px]" />
                Bütün siteler
              </button>
            </span>
          </>
        ) : (
          <>
            <b className="text-[0.9rem] text-ink">Müşteri sesi</b>
            <span className="num">{v ? (v.reviewCount ? (v.partial ? `İlk ${fmtInt(v.reviewCount)} yorum okundu, kalanı okunuyor` : `${fmtInt(v.reviewCount)} yorum okundu`) : "Yorum bulunamadı") : ""}</span>
            {v && <span className="text-ink-3 max-sm:basis-full sm:ml-auto">Siteye göre görmek için grafikte logoya tıklayın</span>}
            {actions}
          </>
        )}
      </div>

      {v ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-3">
          {COLS.map((c) => {
            const split = splitByAbout(v[c.group]);
            const keep = (list: typeof split.product) => (selected ? list.filter(({ ins }) => fromSite(ins).length > 0) : list);
            const product = keep(split.product);
            const seller = keep(split.seller);
            const shown = [...product, ...seller];
            const max = Math.max(1, ...shown.map(({ ins }) => ins.mentions));
            return (
              <div key={c.group} className="scroll-quiet scroll-fade relative min-w-0 overflow-auto border-rule px-4 py-3.5 sm:px-5 min-[1100px]:pb-20 max-md:border-t md:[&+&]:border-l">
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <h2 className={`flex items-center gap-1.5 text-[0.9rem] font-bold ${c.tone}`}>
                    <Icon name={c.icon} className="h-[17px] w-[17px]" />
                    <span className="text-ink">{c.title}</span>
                  </h2>
                  {seller.length > 0 && (
                    <span className="num text-[0.72rem] whitespace-nowrap text-ink-3" title={`Ürünle ilgili konular ${sum(product)} ${c.unit}, satıcıyla ilgili konular ${sum(seller)} ${c.unit} geçiyor`}>
                      ürün {fmtInt(sum(product))} · <span className="text-ink-2">satıcı {fmtInt(sum(seller))}</span>
                    </span>
                  )}
                </div>
                {shown.length ? (
                  <>
                    {product.map(({ ins, index }, n) => (
                      <Fragment key={`${c.group}-${index}`}>
                        {n > 0 && <hr className="my-0.5 border-rule" />}
                        <Item ins={ins} col={c} max={max} quotes={selected ? fromSite(ins) : ins.evidence} lit={highlight?.group === c.group && highlight.index === index} />
                      </Fragment>
                    ))}
                    {seller.length > 0 && (
                      <div className="mt-3 rounded-[10px] bg-paper/80 px-2 pt-2 pb-0.5 -mx-2">
                        <p
                          className="flex items-center gap-1.5 text-[0.74rem] font-semibold text-ink-2"
                          title="Ürünün kendisiyle değil, onu satan mağazanın kargo, paketleme, fatura ve destek işleriyle ilgili yorumlar"
                        >
                          <Icon name="store" className="h-[15px] w-[15px]" />
                          Satıcıyla ilgili
                          <span className="font-normal text-ink-3">ürünle değil</span>
                        </p>
                        {seller.map(({ ins, index }, n) => (
                          <Fragment key={`${c.group}-${index}`}>
                            {n > 0 && <hr className="my-0.5 border-rule" />}
                            <Item ins={ins} col={c} max={max} quotes={selected ? fromSite(ins) : ins.evidence} lit={highlight?.group === c.group && highlight.index === index} muted />
                          </Fragment>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-1.5 text-[0.82rem] text-ink-3">{selected ? c.emptyHere : c.empty}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid flex-1 place-items-center p-8 text-center text-[0.93rem] text-ink-2">
          <div className="max-w-[34ch]">
            {waiting && (
              <span className="mx-auto mb-3 block h-1 w-28 overflow-hidden rounded-full bg-rule" aria-hidden>
                <span className="block h-full w-1/3 animate-[slide_1.4s_var(--ease-out)_infinite] rounded-full bg-ink motion-reduce:animate-none" />
              </span>
            )}
            <p>
              {waiting
                ? "Pazaryerlerindeki yorumlar ve sorular okunuyor. Övülen, şikâyet edilen ve sorulan konular burada toplanır."
                : `Müşteri sesi çıkarılamadı${step.note ? `: ${step.note}` : "."}`}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function Item({
  ins,
  col,
  max,
  quotes,
  lit,
  muted = false,
}: {
  ins: Insight;
  col: (typeof COLS)[number];
  max: number;
  quotes: Insight["evidence"];
  lit: boolean;
  muted?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    const col = el?.offsetParent as HTMLElement | null;
    if (!lit || !el || !col || col.scrollHeight <= col.clientHeight) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    const behavior = reduce ? "auto" : "smooth";
    if (top < col.scrollTop) col.scrollTo({ top: top - 8, behavior });
    else if (bottom > col.scrollTop + col.clientHeight) col.scrollTo({ top: bottom - col.clientHeight + 8, behavior });
  }, [lit, reduce]);
  const q = quotes[0];
  return (
    <div
      ref={ref}
      className={`-mx-2 grid grid-cols-[20px_minmax(0,1fr)] gap-x-2.5 rounded-[8px] px-2 py-2.5 transition-[background-color,box-shadow] duration-200 ${
        lit ? "bg-paper shadow-[inset_0_0_0_1.5px_var(--ink)]" : ""
      }`}
    >
      <span className={`row-span-4 mt-[1px] ${muted ? "text-ink-3" : col.tone}`}>
        <Icon name={iconFor(ins.title)} className="h-5 w-5" />
      </span>
      <p className="flex justify-between gap-2 text-[0.9rem] font-semibold">
        <span className="min-w-0">{ins.title}</span>
        <span className="num text-[0.78rem] font-medium whitespace-nowrap text-ink-3" title={`${fmtInt(ins.mentions)} metinde geçiyor, ${ins.evidence.length} alıntı sayfada doğrulandı`}>
          {fmtInt(ins.mentions)} {col.unit}
        </span>
      </p>
      {col.group !== "questions" && (
        <span className="mt-1.5 mb-1.5 block h-[3px] overflow-hidden rounded-full bg-rule" aria-hidden>
          <motion.span
            className={`block h-full origin-left rounded-full ${muted ? "bg-ink-3" : col.bar}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: ins.mentions / max }}
            transition={{ duration: 0.4, ease: EASE }}
          />
        </span>
      )}
      <p className="text-[0.82rem] leading-[1.45] text-ink-2">{ins.detail}</p>
      {q && (
        <p className="mt-1.5 text-[0.82rem] leading-[1.5]">
          <q className="mark">{q.quote}</q>{" "}
          <a href={q.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-[0.75rem] whitespace-nowrap text-ink-3 underline decoration-rule-strong underline-offset-2 hover:text-ink">
            {siteMeta(q.site).name}
            {arrow}
          </a>
        </p>
      )}
    </div>
  );
}
