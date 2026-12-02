"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import type { HeroPair } from "@/lib/examples";
import type { Market } from "@/lib/hero";
import { LogoShuffle } from "./logo-shuffle";

const tl = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} TL`;
const EASE = [0.23, 1, 0.32, 1] as const;

const SUITS = ["#c9741f", "#2b5687", "#a4412e", "#6a4c93", "#2e6a4c"];

const STAGE_W = 46;
const HAND_W = 9.2;
const HAND = 5;
const DECK = { left: 2.0, top: 25.6 };
const YOU = { left: 12, top: 17.6 };
const REST = { left: 24.6, top: 14.2 };
const LAND = { left: 13.8, top: 16.9 };

function fan(i: number, n: number) {
  const step = n > 1 ? Math.min(8.6, (STAGE_W - 5 - HAND_W) / (n - 1)) : 0;
  const mid = (n - 1) / 2;
  return { left: (STAGE_W - HAND_W - step * (n - 1)) / 2 + i * step, top: 1.8 + (i - mid) ** 2 * 0.42, rotate: (i - mid) * (n > 4 ? 6.5 : 8) };
}

function hostOf(value: string): string | null {
  const q = value.trim();
  if (!/^https?:\/\//i.test(q) && !/\.(com|tr|net)(\/|$)/i.test(q)) return null;
  try {
    return new URL(q.startsWith("http") ? q : `https://${q}`).hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

function draw(size: number, n: number): number[] {
  const idx = Array.from({ length: size }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, n);
}

export type TableHandle = {
  play: () => Promise<void>;
};

type Phase = "idle" | "lift" | "slam" | "done";

export function PistiPair({ pair, pool, offers = 0, link = "", ref }: { pair: HeroPair; pool: Market[]; offers?: number; link?: string; ref?: React.Ref<TableHandle> }) {
  const [deal, setDeal] = useState(0);
  const [hand, setHand] = useState<number[]>(() => pool.slice(0, HAND).map((_, i) => i));
  const [phase, setPhase] = useState<Phase>("idle");
  const stage = useRef<HTMLDivElement>(null);
  const landed = useRef<(() => void) | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const host = hostOf(link);
  const yours = host !== null || phase !== "idle";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const dealAgain = () => {
    setHand(draw(pool.length, HAND));
    setDeal((n) => n + 1);
  };

  useImperativeHandle(ref, () => ({
    play: () =>
      new Promise<void>((resolve) => {
        const box = stage.current?.getBoundingClientRect();
        if (!box || box.bottom < 0 || box.top > window.innerHeight) return resolve();
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        landed.current = finish;
        timers.current.push(setTimeout(finish, 2500));
        setHand(draw(pool.length, HAND));
        setDeal((n) => n + 1);
        setPhase("lift");
      }),
  }));

  const you = tl(pair.you.price);
  const them = tl(pair.them.price);
  const dealt = hand.map((i) => pool[i]).filter(Boolean);
  const afterHand = 0.25 + dealt.length * 0.09;
  const em = (n: number) => `${n}em`;

  const themTarget = {
    idle: { opacity: 1, x: "0em", y: "0em", rotate: 9, scale: 1 },
    lift: { opacity: 1, x: em((LAND.left - REST.left) * 0.35), y: em(-3.8), rotate: -1, scale: 1.07 },
    slam: { opacity: 1, x: em(LAND.left - REST.left), y: em(LAND.top - REST.top), rotate: 5, scale: 1 },
    done: { opacity: 1, x: em(LAND.left - REST.left), y: em(LAND.top - REST.top), rotate: 5, scale: 1 },
  }[phase];
  const themTransition =
    phase === "lift" ? { duration: 0.34, ease: EASE } : phase === "slam" ? { type: "spring" as const, stiffness: 700, damping: 32 } : { type: "spring" as const, stiffness: 260, damping: 24, delay: 0.15 };

  return (
    <figure className="mx-auto w-full max-w-[500px] select-none [container-type:inline-size]" aria-label={yours ? "Sizin ürününüz ve pazaryerleri" : "Örnek sonuç"}>
      <div ref={stage} className="relative h-[42.5em] overflow-hidden rounded-[2.6em] border border-rule bg-paper" style={{ fontSize: `calc(100cqw / ${STAGE_W})` }}>
        <button
          type="button"
          onClick={dealAgain}
          disabled={phase !== "idle"}
          aria-label="Kartları yeniden dağıt"
          title="Yeniden dağıt"
          className="group absolute rounded-[0.9em] outline-offset-4"
          style={{ left: em(DECK.left), top: em(DECK.top), width: "8.4em", height: "11.4em" }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden
              className="card-back absolute h-[10.4em] w-[7.4em] rounded-[0.9em] border border-[#0c120f] shadow-[inset_0_0_0_0.3em_var(--kitchen),inset_0_0_0_0.38em_rgb(223_229_224/0.35)] transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-y-[0.2em] group-active:translate-y-0"
              style={{ left: em(i * 0.45), top: em((2 - i) * 0.45) }}
            />
          ))}
        </button>
        <div className="absolute" style={{ left: em(DECK.left + 0.3), top: em(DECK.top + 12) }}>
          <span className="num block text-[1.25em] leading-tight font-semibold text-ink-2">{yours ? "Pazaryerleri" : offers > 0 ? `${offers} teklif` : ""}</span>
        </div>

        {dealt.map((c, i) => {
          const at = fan(i, dealt.length);
          return (
            <motion.div
              key={`${deal}-${c.name}`}
              className="absolute h-[12.8em] w-[9.2em]"
              style={{ left: em(at.left), top: em(at.top) }}
              initial={{ opacity: 0, x: em(DECK.left - at.left), y: em(DECK.top - at.top), rotate: -20 }}
              animate={{ opacity: 1, x: "0em", y: "0em", rotate: at.rotate }}
              whileHover={{ y: "-0.7em" }}
              transition={{ type: "spring", stiffness: 240, damping: 24, delay: 0.1 + i * 0.07, y: { type: "spring", stiffness: 300, damping: 22 } }}
            >
              <Face suit={SUITS[(i + deal) % SUITS.length]} logo={c.logo} mono={c.name.slice(0, 2)} label={c.name} size="hand" />
            </motion.div>
          );
        })}

        {yours ? (
          <>
            <motion.div
              key="yours"
              className="absolute h-[21.6em] w-[15.6em]"
              style={{ left: em(YOU.left), top: em(YOU.top) }}
              initial={{ opacity: 0, y: "1.4em", rotate: -7 }}
              animate={phase === "done" ? { opacity: 1, y: ["0em", "0.5em", "0em"], rotate: [-7, -9, -7] } : { opacity: 1, y: "0em", rotate: -7 }}
              transition={phase === "done" ? { duration: 0.32, ease: EASE } : { duration: 0.4, ease: EASE }}
            >
              <Face suit="var(--marker)" mono="Siz" price="? TL" label={host ?? "linkinizi bekliyor"} note="Sizin ürününüz" mark size="pair" />
            </motion.div>

            <motion.div
              key="them-back"
              className="absolute z-10 h-[21.6em] w-[15.6em]"
              style={{ left: em(REST.left), top: em(REST.top) }}
              initial={{ opacity: 0, x: "7em", y: "-5em", rotate: 20 }}
              animate={themTarget}
              transition={themTransition}
              onAnimationComplete={() => {
                if (phase === "lift") setPhase("slam");
                else if (phase === "slam") {
                  setPhase("done");
                  timers.current.push(setTimeout(() => landed.current?.(), 550));
                }
              }}
            >
              <span className="sr-only">
                Pazaryerleri:{" "}
                {pool
                  .slice(0, 6)
                  .map((m) => m.name)
                  .join(", ")}{" "}
                ve diğerleri. Fiyatlar tarama sonrası belli olur.
              </span>
              <div
                aria-hidden
                className="card-back flex h-full w-full flex-col items-center justify-center rounded-[1em] border border-ink text-sheet shadow-[inset_0_0_0_0.55em_var(--kitchen),inset_0_0_0_0.63em_rgb(223_229_224/0.35),0_1.2em_1.8em_-1.1em_rgb(23_32_27/0.6)]"
              >
                <span className="block h-[6.6em] w-[6.6em] overflow-hidden rounded-[1.4em] bg-sheet shadow-[0_0.8em_1.6em_-0.9em_rgb(0_0_0/0.7)]">
                  <LogoShuffle markets={pool} fast={phase === "lift" || phase === "slam"} />
                </span>
                <span className="num mt-[0.55em] font-display text-[2.3em] leading-none font-bold">? TL</span>
                <span className="mt-[0.5em] text-[1.15em] text-white/65">pazaryerleri</span>
              </div>
            </motion.div>

            {phase === "done" && (
              <div className="pointer-events-none absolute z-20" style={{ left: em(LAND.left + 7.8), top: em(LAND.top + 10.8) }} aria-hidden>
                {Array.from({ length: 12 }, (_, i) => {
                  const a = (i / 12) * Math.PI * 2;
                  return (
                    <motion.span
                      key={i}
                      className={`absolute h-[0.3em] w-[1.6em] rounded-full ${i % 3 === 0 ? "bg-marker" : "bg-ink"}`}
                      style={{ rotate: `${(a * 180) / Math.PI}deg` }}
                      initial={{ x: "0em", y: "0em", opacity: 1, scaleX: 0.4 }}
                      animate={{ x: em(Math.cos(a) * 15), y: em(Math.sin(a) * 17), opacity: 0, scaleX: 1 }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <motion.div
              key={`ex-you-${deal}`}
              className="absolute h-[21.6em] w-[15.6em]"
              style={{ left: em(YOU.left), top: em(YOU.top) }}
              initial={{ opacity: 0, y: "1.4em", rotate: -7 }}
              animate={{ opacity: 1, y: "0em", rotate: -7 }}
              transition={{ duration: 0.45, ease: EASE, delay: afterHand }}
            >
              <Face suit="var(--marker)" mono="Siz" price={you} label={pair.you.site} note="Sizin sayfanız" mark size="pair" />
            </motion.div>

            <motion.div
              key={`ex-them-${deal}`}
              className="absolute h-[21.6em] w-[15.6em]"
              style={{ left: "22.6em", top: "15.6em" }}
              initial={{ opacity: 0, x: "7em", y: "-5em", rotate: 20 }}
              animate={{ opacity: 1, x: "0em", y: "0em", rotate: 6 }}
              transition={{ type: "spring", stiffness: 260, damping: 22, delay: afterHand + 0.45 }}
            >
              <Face suit="var(--praise)" logo={pair.them.logo} mono={pair.them.shop.slice(0, 2)} price={them} label={pair.them.shop} sub={pair.them.seller} note="En ucuz teklif" size="pair" />
            </motion.div>
          </>
        )}

        <AnimatePresence>
          {(!yours || phase === "done") && (
            <motion.div
              key={yours ? "hit" : `ex-${deal}`}
              className="absolute left-1/2 z-30"
              style={{ top: "34.8em" }}
              role={yours ? "status" : undefined}
              initial={{ opacity: 0, scale: 0.4, x: "-50%", rotate: -4 }}
              animate={{ opacity: 1, scale: yours ? [0.4, 1.3, 1] : 1, x: "-50%", rotate: -4 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={yours ? { duration: 0.4, ease: EASE } : { type: "spring", stiffness: 380, damping: 18, delay: afterHand + 0.95 }}
            >
              <span className="block rounded-full border border-ink bg-marker px-[0.85em] py-[0.18em] font-display text-[2em] leading-tight font-bold text-ink shadow-[0_0.5em_0.9em_-0.4em_rgb(0_0_0/0.6)]">
                {yours ? "Pişti!" : "Pişti"}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <figcaption className="mt-4 text-[0.92rem] leading-relaxed text-ink-2">
        {yours ? (
          <>Fiyatlar tarama bitince belli olur. Pazarı tara dediğinizde ajan pazaryerlerine bakar.</>
        ) : (
          <>
            Örnek, 2 Aralık: {pair.name} kendi sitesinde {you}. Pazaryerlerinde {pair.cheaper} teklif daha ucuz, ortanca {tl(pair.median)}.{" "}
            <Link href={`/kit/${pair.id}`} className="font-semibold text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
              Kitin tamamı
            </Link>
          </>
        )}
      </figcaption>
    </figure>
  );
}

function Face({
  suit,
  logo,
  mono,
  price,
  label,
  sub,
  note,
  mark,
  size,
}: {
  suit: string;
  logo?: string | null;
  mono: string;
  price?: string;
  label: string;
  sub?: string | null;
  note?: string;
  mark?: boolean;
  size: "hand" | "pair";
}) {
  const big = size === "pair";
  const badge = logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt="" draggable={false} className="h-full w-full object-contain" />
  ) : (
    <span className="font-bold" style={{ color: "var(--ink-2)" }}>
      {mono}
    </span>
  );
  const index = (flipped: boolean) => (
    <div className={`flex items-center gap-[0.4em] font-semibold ${big ? "text-[1.15em]" : "text-[0.92em]"} ${flipped ? "rotate-180 self-end" : ""}`} aria-hidden>
      <span className={`grid place-items-center ${big ? "h-[1.3em] w-[1.3em]" : "h-[1.25em] w-[1.25em]"}`}>{badge}</span>
      {price && <span className="num">{price}</span>}
    </div>
  );
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[1em] border border-ink bg-sheet text-ink shadow-[0_0.1em_0_rgb(23_32_27/0.06),0_1.2em_1.8em_-1.1em_rgb(23_32_27/0.5)]">
      <span aria-hidden className={`block w-full flex-none ${big ? "h-[0.8em]" : "h-[0.6em]"}`} style={{ background: suit }} />
      <div className={`flex min-h-0 flex-1 flex-col ${big ? "p-[1.1em]" : "p-[0.6em]"}`}>
        {index(false)}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          {note && <span className={`font-medium text-ink-2 ${big ? "text-[1.15em]" : "text-[0.85em]"}`}>{note}</span>}
          {!mark && <span className={`grid place-items-center ${big ? "mt-[0.5em] h-[3.2em] w-[3.2em]" : price ? "h-[2.4em] w-[2.4em]" : "h-[4.2em] w-[4.2em]"} ${logo ? "" : "text-[1.4em]"}`}>{badge}</span>}
          {price && (
            <span className={`num font-display leading-none font-bold tracking-[-0.03em] ${big ? "mt-[0.35em] text-[2.6em]" : "mt-[0.4em] text-[1.45em]"}`}>
              {mark ? <span className="rounded-[0.2em] bg-marker px-[0.2em]">{price}</span> : price}
            </span>
          )}
          <span className={`max-w-full truncate font-semibold ${big ? "mt-[0.6em] text-[1.25em]" : "mt-[0.45em] text-[1em]"}`}>{label}</span>
          {sub && <span className={`max-w-full truncate text-ink-2 ${big ? "text-[1.1em]" : "text-[0.85em]"}`}>{sub}</span>}
        </div>
        {big && index(true)}
      </div>
    </div>
  );
}

export function CardIndex({ price, mono, logo, flipped }: { price: string; mono?: string; logo?: string | null; flipped?: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 text-[0.78rem] font-semibold ${flipped ? "rotate-180 self-end" : ""}`} aria-hidden>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="h-3.5 w-3.5 object-contain" />
      ) : (
        <span className="text-ink-2">{mono}</span>
      )}
      <span className="num">{price}</span>
    </div>
  );
}
