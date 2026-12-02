"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import type { Kit, Step } from "@/lib/kit";
import { fmtTL } from "@/lib/market";
import { siteMeta } from "@/lib/site-logos";
import { scanView, verdictOf, type MarketView, type Phase, type Row } from "@/lib/view";
import { SiteLogo } from "./icons";

const EASE = [0.23, 1, 0.32, 1] as const;
const STOCK_DOT = (r: Row) => (r.inStock === false ? "out" : r.inStock == null ? "unknown" : "in");

export function MarketPanel({
  kit,
  step,
  phase,
  market,
  selected,
  onSelect,
}: {
  kit: Kit;
  step: Step;
  phase: Phase;
  market: MarketView | null;
  selected: string | null;
  onSelect: (siteKey: string | null) => void;
}) {
  const scan = scanView(kit);
  const others = market?.rows.filter((r) => !r.isSource) ?? [];
  const platforms = new Set(others.map((r) => siteMeta(r.platform).key)).size;
  const meta =
    [scan.searched.length ? `${scan.searched.length} sitede arandı` : "", market ? `${platforms} pazaryerinde ${others.length} teklif` : ""]
      .filter(Boolean)
      .join(", ") || (phase === "waiting" ? "Arama planı hazırlanıyor" : "");
  return (
    <section aria-label="Pazar" className="flex-none rounded-[14px] border border-rule bg-sheet px-5 pt-4 pb-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <Verdict market={market} step={step} phase={phase} />
        <span className="num text-[0.78rem] whitespace-nowrap text-ink-2">{meta}</span>
      </div>
      {market ? (
        <>
          <PriceStrip market={market} selected={selected} onSelect={onSelect} />
          <Rows market={market} selected={selected} onSelect={onSelect} />
        </>
      ) : (
        <ScanWall kit={kit} phase={phase} />
      )}
    </section>
  );
}

function Verdict({ market, step, phase }: { market: MarketView | null; step: Step; phase: Phase }) {
  if (!market) {
    return (
      <p className="font-display text-[1.15rem] leading-snug font-semibold text-ink-2">
        {phase === "waiting"
          ? "Aynı ürün pazaryerlerinde aranıyor."
          : phase === "done"
            ? "Pazaryerlerinde bu ürün için fiyat bulunamadı."
            : `Pazar okunamadı${step.note ? `: ${step.note}` : "."}`}
      </p>
    );
  }
  const { deltaPct: d, cheaperCount: n, sameCount: same, cheapest } = market;
  const kind = verdictOf(market);
  const below = d != null && d < 0 ? <>, ortancanın <b className="text-praise">%{Math.abs(d)} altında</b></> : null;
  return (
    <p className="max-w-[56ch] font-display text-[1.15rem] leading-snug font-semibold">
      {kind === "unread" ? (
        <>Sayfanızda fiyat okunamadı. </>
      ) : kind === "alone" ? (
        <>Pazarda karşılaştırılacak fiyat bulunamadı. </>
      ) : kind === "cheapest" ? (
        <>En ucuz sizsiniz{below}. </>
      ) : kind === "tied" ? (
        <>
          En ucuz fiyat sizde{below}. <span className="text-ink-2">{same} teklif aynı fiyatta.</span>
        </>
      ) : (
        <>
          Fiyatınız ortancanın{" "}
          {d != null && d > 0 ? <b className="text-complaint">%{d} üstünde</b> : d != null && d < 0 ? <b className="text-praise">%{Math.abs(d)} altında</b> : <b>seviyesinde</b>}.{" "}
          <b>{n} teklif</b> sizden ucuz.{" "}
        </>
      )}
      {cheapest && (kind === "unread" || kind === "above") && (
        <span className="text-ink-2">
          En ucuz teklif: {cheapest.platform}, <b className="num text-ink">{fmtTL(cheapest.price)}</b>.
        </span>
      )}
    </p>
  );
}

function ScanWall({ kit, phase }: { kit: Kit; phase: Phase }) {
  const hosts: { host: string; key: string; ok: boolean }[] = [];
  for (const c of kit.calls ?? []) {
    if (c.tool !== "Scrape.do" || c.state === "running") continue;
    const h = c.target.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?…]/)[0];
    if (!h.includes(".")) continue;
    const key = siteMeta(h).key;
    const prev = hosts.find((x) => x.key === key);
    if (prev) prev.ok ||= c.ok;
    else hosts.push({ host: h, key, ok: c.ok });
  }
  if (!hosts.length && phase !== "waiting") return null;
  return (
    <div className="mt-3 mb-1 min-h-[120px]">
      <ul className="flex flex-wrap gap-2">
        <AnimatePresence initial={false}>
          {hosts.map(({ host, key, ok }) => {
            const m = siteMeta(host);
            return (
              <motion.li
                key={key}
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: ok ? 1 : 0.55, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="flex items-center gap-2 rounded-full border border-rule bg-white py-1 pr-3 pl-1 text-[0.85rem]"
              >
                <SiteLogo logo={m.logo} mono={m.mono} size={24} />
                <span className="font-medium">{m.name}</span>
                <span className={`text-[0.75rem] ${ok ? "text-praise" : "text-ink-3"}`}>{ok ? "okundu" : "okunamadı"}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {phase === "waiting" && (
          <li className="flex items-center gap-2 rounded-full border border-dashed border-rule-strong py-1 pr-3 pl-1 text-[0.85rem] text-ink-2">
            <span className="relative grid h-6 w-6 place-items-center">
              <span className="pulse relative h-2.5 w-2.5 rounded-full bg-ink" />
            </span>
            {hosts.length ? "Sıradaki site" : "Ajan linkinizi okuyor"}
          </li>
        )}
      </ul>
    </div>
  );
}

function PriceStrip({ market, selected, onSelect }: { market: MarketView; selected: string | null; onSelect: (k: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [tip, setTip] = useState<{ r: Row; x: number; y: number } | null>(null);
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const { lo, hi, median } = market;
  const pad = 10;
  const span = hi - lo || 1;
  const x = (p: number) => pad + ((p - lo) / span) * Math.max(0, w - 2 * pad);
  const kept = market.rows.filter((r) => r.price != null && !r.outlier);
  const placeOrder = [...kept].sort((a, b) => Number(b.isSource) - Number(a.isSource));
  const placed: { x: number; y: number; s: number }[] = [];
  const ty = 22;
  const laid = placeOrder.map((r) => {
    const px = x(r.price!);
    const sz = r.isSource ? 16 : 11;
    let y = ty;
    while (y < ty + 18 && placed.some((p) => Math.hypot(p.x - px, p.y - y) < (p.s + sz) / 2 + 1)) y += 6;
    placed.push({ x: px, y, s: sz });
    return { r, px, y, sz };
  });
  const dots = [...laid].sort((a, b) => Number(a.r.isSource) - Number(b.r.isSource));
  const ax = x(median);
  const you = dots.find((d) => d.r.isSource);

  return (
    <div ref={box} className="relative mt-2 mb-1 h-[68px]" role="group" aria-label={`Fiyat çizgisi: ${fmtTL(lo)} ile ${fmtTL(hi)} arası, ortanca ${fmtTL(median)}`}>
      {w > 0 && (
        <>
          <div className="absolute right-0 left-0 h-[2px] rounded-full bg-rule" style={{ top: ty - 1 }} aria-hidden />
          <div className="absolute h-[22px] border-l-[1.5px] border-dashed border-ink" style={{ left: ax, top: 11 }} aria-hidden />
          <span className="num absolute top-[50px] -translate-x-1/2 text-[0.72rem] font-semibold whitespace-nowrap" style={{ left: Math.min(Math.max(ax, 60), w - 60) }}>
            Ortanca {fmtTL(median)}
          </span>
          {ax - pad > 110 && <span className="num absolute top-[50px] left-0 text-[0.72rem] text-ink-2">{fmtTL(lo)}</span>}
          {w - pad - ax > 110 && <span className="num absolute top-[50px] right-0 text-[0.72rem] text-ink-2">{fmtTL(hi)}</span>}

          {dots.map(({ r, px, y, sz }, i) => {
            const key = siteMeta(r.platform).key;
            const dim = selected && selected !== key && !r.isSource;
            const state = STOCK_DOT(r);
            return (
              <motion.button
                key={r.key}
                type="button"
                tabIndex={-1}
                aria-hidden
                className={`absolute rounded-full ${r.isSource ? "z-[3]" : ""} ${selected === key ? "z-[2] outline-2 outline-offset-2 outline-ink" : ""}`}
                style={{ left: px - sz / 2, top: y - sz / 2, width: sz, height: sz }}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE, delay: reduce ? 0 : r.isSource ? 0.25 + dots.length * 0.03 : i * 0.03 }}
                whileHover={{ scale: 1.35 }}
                onMouseEnter={() => setTip({ r, x: px, y: y - sz / 2 })}
                onMouseLeave={() => setTip(null)}
                onClick={() => !r.isSource && onSelect(selected === key ? null : key)}
              >
                <span
                  className={`block h-full w-full rounded-full transition-opacity duration-150 ${dim ? "opacity-25" : ""} ${
                    r.isSource
                      ? "bg-marker shadow-[0_0_0_2px_var(--sheet),0_0_0_3.5px_var(--ink)]"
                      : state === "in"
                        ? "bg-praise shadow-[0_0_0_2px_var(--sheet)]"
                        : state === "out"
                          ? "bg-sheet shadow-[inset_0_0_0_2px_var(--ink-3),0_0_0_2px_var(--sheet)]"
                          : "bg-ink-3 shadow-[0_0_0_2px_var(--sheet)]"
                  }`}
                />
              </motion.button>
            );
          })}

          {you && (
            <motion.span
              className="pointer-events-none absolute -top-[6px] -translate-x-1/2 rounded-[5px] bg-ink px-1.5 py-[1px] text-[0.7rem] font-bold whitespace-nowrap text-sheet"
              style={{ left: Math.min(Math.max(you.px, 24), w - 24) }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, delay: reduce ? 0 : 0.45 + dots.length * 0.03 }}
            >
              Siz
            </motion.span>
          )}

          <AnimatePresence>
            {tip && (
              <motion.div
                key="tip"
                className="pointer-events-none absolute z-10 min-w-[150px] rounded-[10px] bg-ink px-3 py-2 text-sheet"
                style={{ left: Math.min(Math.max(tip.x, 80), w - 80), top: tip.y, x: "-50%", y: "calc(-100% - 10px)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                aria-hidden
              >
                <b className="block text-[0.85rem]">{tip.r.isSource ? "Sizin sayfanız" : tip.r.platform}</b>
                {tip.r.seller && !tip.r.isSource && <span className="block text-[0.75rem] text-[#c3ccc6]">{tip.r.seller}</span>}
                <span className="num block font-display text-[1.05rem] font-bold">{fmtTL(tip.r.price!)}</span>
                {!tip.r.isSource && <span className="mt-1 block border-t border-[#34403a] pt-1 text-[0.72rem] text-[#aab5ae]">Yorumları için tıklayın</span>}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

function Rows({ market, selected, onSelect }: { market: MarketView; selected: string | null; onSelect: (k: string | null) => void }) {
  const reduce = useReducedMotion();
  const rows = market.rows;
  const n = Math.ceil(rows.length / 2);
  return (
    <ul
      className="scroll-quiet grid grid-cols-1 sm:grid-flow-col sm:grid-cols-2 sm:gap-x-7 sm:[grid-template-rows:repeat(var(--rows),auto)] min-[1100px]:max-h-[232px] min-[1100px]:overflow-auto"
      style={{ "--rows": n } as React.CSSProperties}
    >
      {rows.map((r, i) => {
        const m = siteMeta(r.platform);
        const sel = selected === m.key;
        const dim = selected && !sel && !r.isSource;
        const cheapest = r.price != null && !r.outlier && r.price === market.lo;
        return (
          <motion.li
            key={r.key}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE, delay: reduce ? 0 : 0.15 + i * 0.035 }}
            className={`border-t border-rule ${i === 0 ? "border-t-0" : ""} ${i === n ? "sm:border-t-0" : ""}`}
          >
            <button
              type="button"
              disabled={r.isSource}
              onClick={() => onSelect(sel ? null : m.key)}
              aria-pressed={r.isSource ? undefined : sel}
              title={r.isSource ? undefined : `${m.name}: yorumlarını göster`}
              className={`grid w-full grid-cols-[22px_minmax(0,1fr)_auto_auto] items-center gap-2.5 rounded-[8px] px-1.5 py-[5px] text-left transition-[background-color,opacity] duration-150 ${dim ? "opacity-45" : ""} ${
                sel ? "bg-paper shadow-[inset_0_0_0_1.5px_var(--ink)]" : r.isSource ? "bg-paper" : "hover:bg-paper"
              }`}
            >
              <SiteLogo logo={m.logo} mono={m.mono} />
              <span className="min-w-0 truncate text-[0.78rem] text-ink-2">
                <b className="mr-1.5 text-[0.88rem] font-semibold text-ink">{r.isSource ? "Sizin sayfanız" : m.name}</b>
                {r.isSource ? m.name : r.inStock === false ? <span className="font-semibold text-ink-3">Tükendi</span> : r.seller}
              </span>
              <span className={`num text-[0.75rem] whitespace-nowrap ${r.outlier ? "text-ink-3" : cheapest ? "font-semibold text-praise" : (r.deltaPct ?? 0) >= 20 ? "font-semibold text-complaint" : "text-ink-2"}`}>
                {r.price == null || r.isSource ? "" : r.outlier ? "hesaba katılmadı" : cheapest ? "En ucuz" : `+%${r.deltaPct}`}
              </span>
              <span className={`num min-w-[78px] text-right text-[0.88rem] font-semibold whitespace-nowrap ${r.outlier ? "text-ink-3 line-through" : ""}`}>
                {r.price == null ? <span className="font-normal text-ink-3">okunamadı</span> : r.isSource ? <span className="rounded-[4px] bg-marker px-1">{fmtTL(r.price)}</span> : fmtTL(r.price)}
              </span>
            </button>
          </motion.li>
        );
      })}
    </ul>
  );
}
