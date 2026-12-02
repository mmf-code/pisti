"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Kit, Step } from "@/lib/kit";
import { fmtTL } from "@/lib/market";
import { siteMeta } from "@/lib/site-logos";
import { couponPlan, marketLanes, priceScale, raisePlan, scanView, verdictOf, type CouponPlan, type MarketView, type Phase, type RaisePlan, type Row } from "@/lib/view";
import { Icon, SiteLogo } from "./icons";

const tlWhole = (n: number) => fmtTL(Math.round(n));

const EASE = [0.23, 1, 0.32, 1] as const;
const COMPACT_LANES = 6;
const PLAN = "plan";

export type PriceMove = { kind: "coupon" | "raise"; pct: number; price: number };

export function MarketPanel({
  kit,
  step,
  phase,
  market,
  selected,
  onSelect,
  onExpand,
  onAskAgent,
  planShown,
  onShowPlan,
}: {
  kit: Kit;
  step: Step;
  phase: Phase;
  market: MarketView | null;
  selected: string | null;
  onSelect: (siteKey: string | null) => void;
  onExpand?: () => void;
  onAskAgent?: (move: PriceMove) => void;
  planShown?: boolean;
  onShowPlan?: (shown: boolean) => void;
}) {
  const scan = scanView(kit);
  const others = market?.rows.filter((r) => !r.isSource) ?? [];
  const platforms = new Set(others.map((r) => siteMeta(r.platform).key)).size;
  const meta =
    [scan.searched.length ? `${scan.searched.length} site tarandı` : "", market ? `${others.length} teklif` : ""].filter(Boolean).join(", ") ||
    (phase === "waiting" ? "Arama planı hazırlanıyor" : "");
  const metaFull = market ? `${scan.searched.length} sitede arandı, ${platforms} pazaryerinde ${others.length} teklif bulundu` : undefined;
  return (
    <section aria-label="Pazar" className="flex-none rounded-[14px] border border-rule bg-sheet px-5 pt-4 pb-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <Verdict market={market} step={step} phase={phase} />
        <span className="flex items-center gap-3">
          <span className="num text-[0.78rem] whitespace-nowrap text-ink-2" title={metaFull}>
            {meta}
          </span>
          {market && onExpand && (
            <button type="button" onClick={onExpand} className="btn btn-line h-[30px] min-h-0 gap-1.5 px-3 text-[0.8rem] whitespace-nowrap">
              <Icon name="expand" className="h-[15px] w-[15px]" />
              Bütün teklifler
            </button>
          )}
        </span>
      </div>
      {market ? (
        <MarketChart market={market} selected={selected} onSelect={onSelect} maxLanes={COMPACT_LANES} onMore={onExpand} onAskAgent={onAskAgent} planShown={planShown} onShowPlan={onShowPlan} />
      ) : (
        <ScanWall kit={kit} phase={phase} />
      )}
    </section>
  );
}

export function Verdict({ market, step, phase }: { market: MarketView | null; step: Step; phase: Phase }) {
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

function cardTone(r: Row, cheapest: boolean): string {
  if (r.isSource) return "border-ink bg-marker";
  if (r.inStock === false) return "border-ink-3 bg-sheet";
  if (cheapest) return "border-praise bg-praise";
  return r.inStock == null ? "border-ink-3 bg-ink-3" : "border-ink bg-ink";
}

const sellerKey = (r: Row) => (r.seller ? r.seller.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim() : "");

function hands(rows: Row[], x: (p: number) => number, gap: number): { r: Row; px: number; j: number; n: number }[] {
  const out: { r: Row; px: number; j: number; n: number }[] = [];
  let start = 0;
  for (let i = 1; i <= rows.length; i++) {
    if (i < rows.length && x(rows[i].price!) - x(rows[i - 1].price!) < gap) continue;
    for (let k = start; k < i; k++) out.push({ r: rows[k], px: x(rows[k].price!), j: k - start, n: i - start });
    start = i;
  }
  return out;
}

const linkArrow = (
  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
    <path d="M4 2h6v6M10 2 3 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export function MarketChart({
  market,
  selected,
  onSelect,
  roomy = false,
  maxLanes,
  onMore,
  onAskAgent,
  planShown = true,
  onShowPlan,
}: {
  market: MarketView;
  selected: string | null;
  onSelect: (k: string | null) => void;
  roomy?: boolean;
  maxLanes?: number;
  onMore?: () => void;
  onAskAgent?: (move: PriceMove) => void;
  planShown?: boolean;
  onShowPlan?: (shown: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [hot, setHot] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const [landed, setLanded] = useState(false);
  const [wasShown, setWasShown] = useState(planShown);
  if (wasShown !== planShown) {
    setWasShown(planShown);
    setLanded(false);
  }

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const all = useMemo(() => marketLanes(market, (p) => siteMeta(p).key), [market]);
  const coupon = useMemo(() => couponPlan(market), [market]);
  const raise = useMemo(() => (coupon ? null : raisePlan(market)), [market, coupon]);
  const plan = planShown ? (coupon ?? raise) : null;
  const planOn = plan != null && ((hot ?? pinned) === PLAN || (hot ?? pinned) == null);
  const own = all.find((l) => l.isSource);
  const slide = reduce ? 0 : 1.1;
  const passed = (r: Row) =>
    landed && plan != null && own != null && !r.isSource && !r.outlier && r.price != null && r.price > Math.min(plan.price, own.min) && r.price < Math.max(plan.price, own.min);
  const shops = all.filter((l) => !l.isSource);
  const shown = maxLanes && shops.length > maxLanes ? shops.slice(0, maxLanes) : shops;
  const lanes = own ? [...shown, own] : shown;
  const scale = priceScale(shown.flatMap((l) => l.rows.map((r) => r.price!)), own?.min ?? null);
  const H = roomy ? 56 : 42;
  const cw = roomy ? 15 : 12;
  const ch = roomy ? 21 : 17;
  const x = (p: number) => scale.at(p) * w;

  const cards = lanes.flatMap((l) => l.rows);
  const fallback = shown[0]?.rows[0] ?? own?.rows[0] ?? null;
  const active = cards.find((r) => r.key === (hot ?? pinned)) ?? fallback;
  const activeSeller = active && (hot ?? pinned) ? sellerKey(active) : "";
  const alsoOn = active && sellerKey(active) ? [...new Set(shops.filter((l) => l.rows.some((r) => r.key !== active.key && sellerKey(r) === sellerKey(active)) && l.key !== siteMeta(active.platform).key).map((l) => siteMeta(l.platform).name))] : [];

  const medianX = x(market.median);
  const showMedian = scale.broken === null || (market.median >= scale.lo && market.median <= scale.hi);
  const ownX = own ? x(own.min) : null;
  const cutX = scale.broken === "high" ? 0.875 * w : scale.broken === "low" ? 0.125 * w : null;
  const height = lanes.length * H;
  let order = 0;

  return (
    <div className="mt-3">
      <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-2 sm:grid-cols-[var(--head)_minmax(0,1fr)] sm:gap-x-4" style={{ "--head": roomy ? "240px" : "190px" } as React.CSSProperties}>
        <span />
        <div className="relative h-[20px]" aria-hidden>
          {w > 0 && ownX != null && (
            <span className="absolute top-0 -translate-x-1/2 rounded-[5px] bg-ink px-1.5 py-[1px] text-[0.7rem] font-bold whitespace-nowrap text-sheet" style={{ left: Math.min(Math.max(ownX, 16), w - 16) }}>
              Siz
            </span>
          )}
          {w > 0 && plan && ownX != null && Math.abs(x(plan.price) - ownX) > 72 && (
            <motion.span
              className="absolute top-0 -translate-x-1/2 rounded-[5px] border border-dashed border-ink bg-marker px-1.5 text-[0.7rem] font-bold whitespace-nowrap text-ink"
              style={{ left: Math.min(Math.max(x(plan.price), 34), w - 34) }}
              initial={{ opacity: 0, x: ownX - x(plan.price) }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ x: { duration: slide, ease: EASE, delay: 0.15 }, opacity: { duration: 0.2 } }}
            >
              %{plan.pct} {coupon ? "kupon" : "zam"}
            </motion.span>
          )}
        </div>

        <ul aria-label="Pazaryerleri">
          {lanes.map((l) => {
            const m = siteMeta(l.platform);
            const sel = selected === l.key;
            const body = (
              <>
                <SiteLogo logo={m.logo} mono={m.mono} size={roomy ? 32 : 28} />
                <span className="min-w-0 max-sm:hidden">
                  <b className={`block truncate font-semibold ${roomy ? "text-[0.95rem]" : "text-[0.86rem]"}`}>{l.isSource ? "Sizin sayfanız" : m.name}</b>
                  <span className="num block truncate text-[0.72rem] text-ink-2">
                    {l.isSource ? m.name : l.rows.length > 1 ? `${l.rows.length} satıcı, ${tlWhole(l.min)}'den` : (l.rows[0].seller ?? "tek teklif")}
                  </span>
                </span>
              </>
            );
            return (
              <li key={l.key} style={{ height: H }} className="flex items-center">
                {l.isSource ? (
                  <span className="flex min-w-0 items-center gap-2.5 px-1">{body}</span>
                ) : (
                  <button
                    type="button"
                    aria-pressed={sel}
                    onClick={() => onSelect(sel ? null : l.key)}
                    title={`${m.name}: yorumlarını göster`}
                    aria-label={`${m.name}, ${l.rows.length} satıcı, en ucuz ${tlWhole(l.min)}. Yorumlarını göster`}
                    className={`flex w-full min-w-0 items-center gap-2.5 rounded-[9px] px-1 py-1 text-left transition-[background-color,opacity] duration-150 ${
                      sel ? "bg-paper shadow-[inset_0_0_0_1.5px_var(--ink)]" : "hover:bg-paper"
                    } ${selected && !sel ? "opacity-50" : ""}`}
                  >
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <div ref={box} className="relative" style={{ height }} role="group" aria-label={`Fiyat grafiği: diğer teklifler ${tlWhole(scale.lo)} ile ${tlWhole(scale.hi)} arası, ortanca ${tlWhole(market.median)}`}>
          {lanes.map((l, i) => (
            <span
              key={l.key}
              aria-hidden
              className={`absolute right-0 left-0 border-b border-rule ${l.isSource ? "border-b-0 bg-paper/70" : ""} ${selected === l.key ? "bg-paper" : ""} ${i === 0 ? "border-t" : ""}`}
              style={{ top: i * H, height: H }}
            />
          ))}
          {w > 0 && (
            <>
              {showMedian && <span aria-hidden className="absolute top-0 border-l-[1.5px] border-dashed border-ink/70" style={{ left: medianX, height }} />}
              {ownX != null && <span aria-hidden className="absolute top-0 border-l-[1.5px] border-ink" style={{ left: ownX, height: height - H / 2 }} />}
              {cutX != null && (
                <span
                  className="absolute top-0 w-[12px] -translate-x-1/2 bg-sheet"
                  style={{ left: cutX, height, backgroundImage: "repeating-linear-gradient(-58deg, transparent 0 4px, var(--rule-strong) 4px 5px)" }}
                  title="Ölçek burada kesildi: fiyatınız diğer tekliflerden çok uzakta"
                >
                  <span className="sr-only">Ölçek burada kesildi</span>
                </span>
              )}

              {lanes.map((l, i) =>
                hands(l.rows, x, cw + 1).map(({ r, px, j, n }) => {
                  const mid = (n - 1) / 2;
                  const spread = Math.min(6, (H - ch - 8) / Math.max(1, n - 1));
                  const isActive = active?.key === r.key && Boolean(hot ?? pinned);
                  const sameSeller = !isActive && activeSeller !== "" && sellerKey(r) === activeSeller;
                  const dim = selected && selected !== l.key && !r.isSource;
                  const cheapest = !r.isSource && r.price === scale.lo;
                  const big = r.isSource ? 4 : 0;
                  const delay = reduce ? 0 : 0.05 + order++ * 0.03;
                  return (
                    <motion.button
                      key={r.key}
                      type="button"
                      aria-pressed={pinned === r.key}
                      aria-label={`${r.isSource ? "Sizin sayfanız" : siteMeta(r.platform).name}${r.seller && !r.isSource ? `, ${r.seller}` : ""}, ${fmtTL(r.price!)}${r.inStock === false ? ", tükendi" : ""}`}
                      className={`absolute rounded-[3px] border-[1.5px] ${cardTone(r, cheapest)} ${isActive ? "z-[5]" : r.isSource ? "z-[3]" : sameSeller ? "z-[2]" : ""} ${
                        isActive ? "shadow-[0_0_0_2px_var(--sheet),0_0_0_3.5px_var(--ink)]" : sameSeller || (planOn && passed(r)) ? "shadow-[0_0_0_2.5px_var(--marker)]" : "shadow-[0_0_0_1.5px_var(--sheet)]"
                      } ${dim ? "opacity-25" : ""}`}
                      style={{ left: px - (cw + big) / 2, top: i * H + (H - ch - big) / 2, width: cw + big, height: ch + big }}
                      initial={{ opacity: 0, y: -10, rotate: 0 }}
                      animate={{ opacity: dim ? 0.25 : 1, x: (j - mid) * 4, y: (j - mid) * spread, rotate: (j - mid) * Math.min(9, 30 / n), scale: isActive ? 1.3 : 1 }}
                      transition={{ duration: 0.3, ease: EASE, delay, scale: { duration: 0.14, delay: 0 }, opacity: { duration: 0.2, delay: dim ? 0 : delay } }}
                      onMouseEnter={() => setHot(r.key)}
                      onMouseLeave={() => setHot(null)}
                      onFocus={() => setHot(r.key)}
                      onBlur={() => setHot(null)}
                      onClick={() => setPinned(pinned === r.key ? null : r.key)}
                    />
                  );
                }),
              )}

              {plan && own && ownX != null && Math.abs(x(plan.price) - ownX) > cw && (
                <>
                  <motion.span
                    aria-hidden
                    className="absolute border-t-[1.5px] border-dashed border-ink/60"
                    style={{ left: Math.min(x(plan.price), ownX), width: Math.abs(ownX - x(plan.price)), top: (lanes.length - 0.5) * H, transformOrigin: ownX > x(plan.price) ? "right" : "left" }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: slide, ease: EASE, delay: 0.15 }}
                  />
                  <motion.button
                    type="button"
                    aria-pressed={pinned === PLAN}
                    aria-label={coupon ? `Pişti'nin kupon önerisi: yüzde ${plan.pct} kuponla ${fmtTL(plan.price)}` : `Pişti'nin zam önerisi: yüzde ${plan.pct} zamla ${fmtTL(plan.price)}`}
                    className={`absolute z-[4] grid place-items-center rounded-[4px] border-[1.5px] border-dashed border-ink bg-marker/35 ${
                      (hot ?? pinned) === PLAN ? "shadow-[0_0_0_2px_var(--sheet),0_0_0_3.5px_var(--ink)]" : "shadow-[0_0_0_1.5px_var(--sheet)]"
                    }`}
                    style={{ left: x(plan.price) - (cw + 6) / 2, top: (lanes.length - 1) * H + (H - ch - 6) / 2, width: cw + 6, height: ch + 6 }}
                    initial={{ opacity: 0, x: ownX - x(plan.price) }}
                    animate={{ opacity: 1, x: 0, scale: (hot ?? pinned) === PLAN ? 1.25 : 1 }}
                    transition={{ x: { duration: slide, ease: EASE, delay: 0.15 }, opacity: { duration: 0.2 }, scale: { duration: 0.14 } }}
                    onAnimationComplete={() => setLanded(true)}
                    onMouseEnter={() => setHot(PLAN)}
                    onMouseLeave={() => setHot(null)}
                    onFocus={() => setHot(PLAN)}
                    onBlur={() => setHot(null)}
                    onClick={() => setPinned(pinned === PLAN ? null : PLAN)}
                  >
                    {coupon ? (
                      <span aria-hidden className="text-[0.62rem] leading-none font-bold text-ink">
                        %
                      </span>
                    ) : (
                      <svg width="9" height="10" viewBox="0 0 9 10" aria-hidden className="text-ink">
                        <path d="M4.5 9.2V1.6M1.3 4.7 4.5 1.4l3.2 3.3" fill="none" stroke="currentColor" strokeWidth="1.7" />
                      </svg>
                    )}
                  </motion.button>
                </>
              )}
            </>
          )}
        </div>

        <span />
        <div className="num relative h-[22px] text-[0.72rem]" aria-hidden>
          {w > 0 && (
            <>
              {showMedian && (
                <span className="absolute top-[5px] -translate-x-1/2 font-semibold whitespace-nowrap" style={{ left: Math.min(Math.max(medianX, 62), w - 62) }}>
                  Ortanca {tlWhole(market.median)}
                </span>
              )}
              {(!showMedian || medianX - x(scale.lo) > 118) && (
                <span className="absolute top-[5px] whitespace-nowrap text-ink-2" style={{ left: Math.max(0, x(scale.lo) - 6) }}>
                  {tlWhole(scale.lo)}
                </span>
              )}
              {scale.hi > scale.lo && (!showMedian || x(scale.hi) - medianX > 118) && (
                <span className="absolute top-[5px] -translate-x-full whitespace-nowrap text-ink-2" style={{ left: x(scale.hi) + 6 }}>
                  {tlWhole(scale.hi)}
                </span>
              )}
              {ownX != null && scale.broken && (
                <span className={`absolute top-[5px] font-semibold whitespace-nowrap ${scale.broken === "high" ? "right-0" : "left-0"}`}>{tlWhole(own!.min)}</span>
              )}
            </>
          )}
        </div>
      </div>

      {((maxLanes != null && shops.length > shown.length) || (onShowPlan && (coupon ?? raise))) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
          {onShowPlan && (coupon ?? raise) && <PlanCard kind={coupon ? "coupon" : "raise"} pct={(coupon ?? raise)!.pct} shown={planShown} onToggle={() => onShowPlan(!planShown)} />}
          {maxLanes != null && shops.length > shown.length && (
            <p className="text-[0.78rem] text-ink-2">
              <button
                type="button"
                onClick={onMore}
                title={`Grafikte en ucuz ${shown.length} pazaryeri var`}
                className="inline-flex items-center gap-1 font-semibold text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
              >
                <Icon name="plus" className="h-3.5 w-3.5" />
                {shops.length - shown.length} pazaryeri daha
              </button>
            </p>
          )}
        </div>
      )}

      {planOn ? (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE, delay: landed ? 0 : slide + 0.1 }}>
          {coupon ? (
            <CouponLine plan={coupon} market={market} onAskAgent={onAskAgent && (() => onAskAgent({ kind: "coupon", pct: coupon.pct, price: coupon.price }))} />
          ) : (
            raise && <RaiseLine plan={raise} onAskAgent={onAskAgent && (() => onAskAgent({ kind: "raise", pct: raise.pct, price: raise.price }))} />
          )}
        </motion.div>
      ) : (
        active && <OfferLine r={active} market={market} lo={scale.lo} alsoOn={alsoOn} />
      )}
    </div>
  );
}

function PlanCard({ kind, pct, shown, onToggle }: { kind: "coupon" | "raise"; pct: number; shown: boolean; onToggle: () => void }) {
  const tone = kind === "coupon" ? "praise" : "complaint";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={shown}
      aria-label={kind === "coupon" ? `Pişti'nin önerisi: yüzde ${pct} kupon` : `Pişti'nin önerisi: yüzde ${pct} zam`}
      className="group relative h-[30px] w-[22px] shrink-0 [perspective:300px]"
    >
      <motion.span
        aria-hidden
        className="absolute inset-0 [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: shown ? 180 : 0 }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <span
          className={`absolute inset-0 rounded-[3px] border-[1.5px] border-ink shadow-[inset_0_0_0_2px_var(--sheet)] transition-transform duration-150 [backface-visibility:hidden] group-hover:-translate-y-0.5 ${
            tone === "praise" ? "bg-praise" : "bg-complaint"
          }`}
        />
        <span
          className={`num absolute inset-0 grid place-items-center rounded-[3px] border-[1.5px] bg-sheet text-[0.56rem] leading-none font-bold [backface-visibility:hidden] [transform:rotateY(180deg)] ${
            tone === "praise" ? "border-praise text-praise" : "border-complaint text-complaint"
          }`}
        >
          %{pct}
        </span>
      </motion.span>
    </button>
  );
}

function RaiseLine({ plan, onAskAgent }: { plan: RaisePlan; onAskAgent?: () => void }) {
  const dearer = plan.total - plan.cheaper;
  return (
    <div className="mt-2 flex min-h-[44px] flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border border-dashed border-ink/50 bg-marker/20 px-3 py-2 text-[0.84rem]">
      <svg width="20" height="20" viewBox="0 0 22 22" fill="none" aria-hidden className="shrink-0">
        <rect x="2.5" y="4" width="10" height="14" rx="2" transform="rotate(-10 7.5 11)" stroke="currentColor" strokeWidth="1.6" />
        <rect x="9" y="3.5" width="10" height="14" rx="2" transform="rotate(8 14 10.5)" fill="currentColor" />
      </svg>
      <b className="font-semibold">Pişti&apos;nin önerisi</b>
      <span>
        <b className="num">%{plan.pct} zam</b> yaparsanız fiyatınız <b className="num rounded-[4px] bg-marker px-1">{fmtTL(plan.price)}</b> olur,{" "}
        {plan.limit === "next" ? <>bir sonraki teklif ({fmtTL(plan.ceiling)}) yine sizden pahalı kalır.</> : <>pazarın ortancasını ({fmtTL(plan.median)}) geçmez.</>}
      </span>
      <span className="num text-ink-2">
        {plan.cheaper === 0 ? `Yine en ucuz siz olursunuz: ${plan.total} teklifin hepsi sizden pahalı kalır.` : `${plan.total} tekliften ${dearer} tanesi sizden pahalı kalır, ${plan.cheaper} tanesi ucuz.`}
      </span>
      <span className="basis-full text-[0.76rem] text-ink-2">Sayıları kod hesapladı. Satış verisi yok: bu bir fiyat konumu hesabı, kâr hesabı değil.</span>
      {onAskAgent && (
        <button type="button" onClick={onAskAgent} className="btn btn-ink ml-auto h-8 min-h-0 px-3 text-[0.8rem]">
          Ajana sor
        </button>
      )}
    </div>
  );
}

function CouponLine({ plan, market, onAskAgent }: { plan: CouponPlan; market: MarketView; onAskAgent?: () => void }) {
  const dearer = plan.total - plan.cheaper;
  return (
    <div className="mt-2 flex min-h-[44px] flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border border-dashed border-ink/50 bg-marker/20 px-3 py-2 text-[0.84rem]">
      <svg width="20" height="20" viewBox="0 0 22 22" fill="none" aria-hidden className="shrink-0">
        <rect x="2.5" y="4" width="10" height="14" rx="2" transform="rotate(-10 7.5 11)" stroke="currentColor" strokeWidth="1.6" />
        <rect x="9" y="3.5" width="10" height="14" rx="2" transform="rotate(8 14 10.5)" fill="currentColor" />
      </svg>
      <b className="font-semibold">Pişti&apos;nin önerisi</b>
      <span>
        <b className="num">%{plan.pct} kupon</b> tanımlarsanız fiyatınız <b className="num rounded-[4px] bg-marker px-1">{fmtTL(plan.price)}</b> olur, pazarın ortancasına ({fmtTL(market.median)}) iner.
      </span>
      <span className="num text-ink-2">
        {plan.total} tekliften {dearer} tanesi sizden pahalı kalır{plan.cheaper > 0 ? `, ${plan.cheaper} tanesi ucuz` : ""}.
      </span>
      <span className="basis-full text-[0.76rem] text-ink-2">Sayıları kod hesapladı. Satış verisi yok: bu bir fiyat konumu hesabı, kâr hesabı değil.</span>
      {onAskAgent && (
        <button type="button" onClick={onAskAgent} className="btn btn-ink ml-auto h-8 min-h-0 px-3 text-[0.8rem]">
          Ajana sor
        </button>
      )}
    </div>
  );
}

function OfferLine({ r, market, lo, alsoOn }: { r: Row; market: MarketView; lo: number; alsoOn: string[] }) {
  const m = siteMeta(r.platform);
  const src = market.sourcePrice;
  const gap = src != null && !r.isSource ? src - r.price! : null;
  const cheapest = !r.isSource && r.price === lo;
  return (
    <div className="mt-2 flex min-h-[44px] flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] bg-paper px-3 py-2 text-[0.84rem]">
      <SiteLogo logo={m.logo} mono={m.mono} />
      <span className="min-w-0">
        <b className="font-semibold">{r.isSource ? "Sizin sayfanız" : m.name}</b>
        {(r.isSource || r.seller) && <span className="ml-1.5 text-ink-2">{r.isSource ? m.name : r.seller}</span>}
      </span>
      <b className={`num font-display text-[1rem] ${r.isSource ? "rounded-[4px] bg-marker px-1" : ""}`}>{fmtTL(r.price!)}</b>
      {cheapest && <span className="font-semibold text-praise">En ucuz</span>}
      {gap != null && gap !== 0 && <span className={`num ${gap > 0 ? "text-complaint" : "text-praise"}`}>{gap > 0 ? `sizden ${fmtTL(gap)} ucuz` : `sizden ${fmtTL(-gap)} pahalı`}</span>}
      {r.inStock === false && <span className="font-semibold text-ink-3">Tükendi</span>}
      {alsoOn.length > 0 && <span className="text-ink-2">Ayrıca: {alsoOn.join(", ")}</span>}
      <a href={r.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-[0.8rem] font-semibold whitespace-nowrap underline decoration-rule-strong underline-offset-2 hover:decoration-ink">
        {r.isSource ? "Sayfanızı aç" : "Teklifi aç"} {linkArrow}
      </a>
    </div>
  );
}

export function OfferRows({ market, selected, onSelect }: { market: MarketView; selected: string | null; onSelect: (k: string | null) => void }) {
  const reduce = useReducedMotion();
  const rows = market.rows;
  const n = Math.ceil(rows.length / 2);
  return (
    <ul
      className="scroll-quiet grid grid-cols-1 sm:grid-flow-col sm:grid-cols-2 sm:gap-x-7 sm:[grid-template-rows:repeat(var(--rows),auto)]"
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
