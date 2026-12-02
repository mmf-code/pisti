"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useState } from "react";
import type { HeroPair } from "@/lib/examples";
import type { HandCard } from "@/lib/hero";

const tl = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} TL`;
const EASE = [0.23, 1, 0.32, 1] as const;

const SUITS = ["#c9741f", "#2b5687", "#a4412e", "#6a4c93"];
const FELT = "#245c46";
const FELT_EDGE = "#1a4635";

const STAGE_W = 46;
const HAND_W = 9.2;
const MAX_HAND = 5;
const DECK = { left: 2.0, top: 25.6 };

function fan(i: number, n: number) {
  const step = n > 1 ? Math.min(8.6, (STAGE_W - 5 - HAND_W) / (n - 1)) : 0;
  const mid = (n - 1) / 2;
  return { left: (STAGE_W - HAND_W - step * (n - 1)) / 2 + i * step, top: 1.8 + (i - mid) ** 2 * 0.42, rotate: (i - mid) * (n > 4 ? 6.5 : 8) };
}

export function PistiPair({ pair, hand = [], offers = 0, felt = false }: { pair: HeroPair; hand?: HandCard[]; offers?: number; felt?: boolean }) {
  const [deal, setDeal] = useState(0);
  const you = tl(pair.you.price);
  const them = tl(pair.them.price);
  const dealt = hand.slice(0, MAX_HAND);
  const afterHand = 0.25 + dealt.length * 0.09;

  return (
    <figure className="mx-auto w-full max-w-[500px] select-none [container-type:inline-size]" aria-label="Örnek sonuç">
      <div
        key={deal}
        className={`relative h-[42.5em] overflow-hidden rounded-[2.6em] border ${felt ? "border-ink shadow-[0_2.4em_3.4em_-2.2em_rgb(23_32_27/0.65)]" : "border-rule bg-paper"}`}
        style={{
          fontSize: `calc(100cqw / ${STAGE_W})`,
          ...(felt && {
            backgroundColor: FELT,
            backgroundImage: `radial-gradient(120% 90% at 50% 40%, transparent 55%, ${FELT_EDGE} 100%), repeating-linear-gradient(45deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 7px), repeating-linear-gradient(-45deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 7px)`,
          }),
        }}
      >
        <button
          type="button"
          onClick={() => setDeal((n) => n + 1)}
          aria-label="Kartları yeniden dağıt"
          title="Yeniden dağıt"
          className="group absolute rounded-[0.9em] outline-offset-4 focus-visible:outline-sheet"
          style={{ left: `${DECK.left}em`, top: `${DECK.top}em`, width: "8.4em", height: "11.4em" }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden
              className="card-back absolute h-[10.4em] w-[7.4em] rounded-[0.9em] border border-[#0c120f] shadow-[inset_0_0_0_0.3em_var(--kitchen),inset_0_0_0_0.38em_rgb(223_229_224/0.35)] transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-y-[0.2em] group-active:translate-y-0"
              style={{ left: `${i * 0.45}em`, top: `${(2 - i) * 0.45}em` }}
            />
          ))}
        </button>
        {offers > 0 && (
          <div className="absolute" style={{ left: `${DECK.left + 0.3}em`, top: `${DECK.top + 12}em` }}>
            <span className={`num block text-[1.25em] leading-tight font-semibold ${felt ? "text-[#e6eee9]" : "text-ink-2"}`}>{offers} teklif</span>
          </div>
        )}

        {dealt.map((c, i) => {
          const at = fan(i, dealt.length);
          return (
            <motion.div
              key={`${c.shop}-${c.seller}-${i}`}
              className="absolute h-[12.8em] w-[9.2em]"
              style={{ left: `${at.left}em`, top: `${at.top}em` }}
              initial={{ opacity: 0, x: `${DECK.left - at.left}em`, y: `${DECK.top - at.top}em`, rotate: -20 }}
              animate={{ opacity: 1, x: 0, y: 0, rotate: at.rotate }}
              whileHover={{ y: "-0.7em" }}
              transition={{ type: "spring", stiffness: 240, damping: 24, delay: 0.15 + i * 0.09, y: { type: "spring", stiffness: 300, damping: 22 } }}
            >
              <Face suit={SUITS[i % SUITS.length]} logo={c.logo} mono={c.mono} price={tl(c.price)} label={c.shop} sub={c.seller} size="hand" />
            </motion.div>
          );
        })}

        <motion.div
          className="absolute h-[21.6em] w-[15.6em]"
          style={{ left: "12em", top: "17.6em" }}
          initial={{ opacity: 0, y: "1.4em", rotate: -7 }}
          animate={{ opacity: 1, y: 0, rotate: -7 }}
          transition={{ duration: 0.45, ease: EASE, delay: afterHand }}
        >
          <Face suit="var(--marker)" mono="Siz" price={you} label={pair.you.site} note="Sizin sayfanız" mark size="pair" />
        </motion.div>

        <motion.div
          className="absolute h-[21.6em] w-[15.6em]"
          style={{ left: "22.6em", top: "15.6em" }}
          initial={{ opacity: 0, x: "7em", y: "-5em", rotate: 20 }}
          animate={{ opacity: 1, x: 0, y: 0, rotate: 6 }}
          transition={{ type: "spring", stiffness: 260, damping: 22, delay: afterHand + 0.45 }}
        >
          <Face suit="var(--praise)" logo={pair.them.logo} mono={pair.them.shop.slice(0, 2)} price={them} label={pair.them.shop} sub={pair.them.seller} note="En ucuz teklif" size="pair" />
        </motion.div>

        <motion.div
          className="absolute left-1/2"
          style={{ top: "34.8em" }}
          initial={{ opacity: 0, scale: 0.8, x: "-50%", rotate: -4 }}
          animate={{ opacity: 1, scale: 1, x: "-50%", rotate: -4 }}
          transition={{ type: "spring", stiffness: 380, damping: 18, delay: afterHand + 0.95 }}
        >
          <span className="block rounded-full border border-ink bg-marker px-[0.85em] py-[0.18em] font-display text-[2em] leading-tight font-bold text-ink shadow-[0_0.5em_0.9em_-0.4em_rgb(0_0_0/0.6)]">Pişti</span>
        </motion.div>
      </div>

      <figcaption className="mt-4 text-[0.92rem] leading-relaxed text-ink-2">
        Örnek, 2 Aralık: {pair.name} kendi sitesinde {you}. Pazaryerlerinde {pair.cheaper} teklif daha ucuz, ortanca {tl(pair.median)}.{" "}
        <Link href={`/kit/${pair.id}`} className="font-semibold text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
          Kitin tamamı
        </Link>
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
  price: string;
  label: string;
  sub?: string | null;
  note?: string;
  mark?: boolean;
  size: "hand" | "pair";
}) {
  const big = size === "pair";
  const badge = logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt="" className="h-full w-full object-contain" />
  ) : (
    <span className="font-bold" style={{ color: "var(--ink-2)" }}>
      {mono}
    </span>
  );
  const index = (flipped: boolean) => (
    <div className={`flex items-center gap-[0.4em] font-semibold ${big ? "text-[1.15em]" : "text-[0.92em]"} ${flipped ? "rotate-180 self-end" : ""}`} aria-hidden>
      <span className={`grid place-items-center ${big ? "h-[1.3em] w-[1.3em]" : "h-[1.25em] w-[1.25em]"}`}>{badge}</span>
      <span className="num">{price}</span>
    </div>
  );
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[1em] border border-ink bg-sheet text-ink shadow-[0_0.1em_0_rgb(23_32_27/0.06),0_1.2em_1.8em_-1.1em_rgb(23_32_27/0.5)]">
      <span aria-hidden className={`block w-full flex-none ${big ? "h-[0.8em]" : "h-[0.6em]"}`} style={{ background: suit }} />
      <div className={`flex min-h-0 flex-1 flex-col ${big ? "p-[1.1em]" : "p-[0.6em]"}`}>
        {index(false)}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          {note && <span className={`font-medium text-ink-2 ${big ? "text-[1.15em]" : "text-[0.85em]"}`}>{note}</span>}
          {!mark && <span className={`grid place-items-center ${big ? "mt-[0.5em] h-[3.2em] w-[3.2em]" : "h-[2.4em] w-[2.4em]"} ${logo ? "" : "text-[1.4em]"}`}>{badge}</span>}
          <span className={`num font-display leading-none font-bold tracking-[-0.03em] ${big ? "mt-[0.35em] text-[2.6em]" : "mt-[0.4em] text-[1.45em]"}`}>
            {mark ? <span className="rounded-[0.2em] bg-marker px-[0.2em]">{price}</span> : price}
          </span>
          <span className={`max-w-full truncate font-semibold ${big ? "mt-[0.6em] text-[1.25em]" : "mt-[0.35em] text-[0.95em]"}`}>{label}</span>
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
