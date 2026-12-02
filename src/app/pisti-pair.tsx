"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { HeroPair } from "@/lib/examples";

const tl = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} TL`;

export function PistiPair({ pair }: { pair: HeroPair }) {
  const ease = [0.23, 1, 0.32, 1] as const;
  const you = tl(pair.you.price);
  const them = tl(pair.them.price);

  return (
    <figure className="relative mx-auto w-full max-w-[380px] select-none" aria-label="Örnek sonuç">
      <div className="relative h-[330px] sm:h-[360px]">
        <motion.div
          className="playing-card absolute top-8 left-0 flex h-[280px] w-[200px] flex-col p-4 sm:h-[300px] sm:w-[214px]"
          initial={{ opacity: 0, y: 14, rotate: -7 }}
          animate={{ opacity: 1, y: 0, rotate: -7 }}
          transition={{ duration: 0.45, ease }}
        >
          <CardIndex price={you} mono="Siz" />
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="text-sm text-ink-2">Sizin sayfanız</span>
            <span className="mt-1 font-display text-[2.1rem] leading-none font-bold tracking-[-0.03em]">
              <span className="rounded-[6px] bg-marker px-1.5">{you}</span>
            </span>
            <span className="mt-2 text-sm font-medium">{pair.you.site}</span>
          </div>
          <CardIndex price={you} mono="Siz" flipped />
        </motion.div>

        <motion.div
          className="playing-card absolute top-0 left-[128px] flex sm:left-[150px] h-[280px] w-[200px] flex-col p-4 sm:h-[300px] sm:w-[214px]"
          initial={{ opacity: 0, x: 70, y: -40, rotate: 18 }}
          animate={{ opacity: 1, x: 0, y: 0, rotate: 6 }}
          transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.45 }}
        >
          <CardIndex price={them} logo={pair.them.logo} />
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            {pair.them.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pair.them.logo} alt="" className="h-9 w-9 object-contain" />
            )}
            <span className="mt-3 font-display text-[2.1rem] leading-none font-bold tracking-[-0.03em]">{them}</span>
            <span className="mt-2 text-sm font-medium">{pair.them.shop}</span>
            {pair.them.seller && <span className="text-sm text-ink-2">{pair.them.seller}</span>}
          </div>
          <CardIndex price={them} logo={pair.them.logo} flipped />
        </motion.div>

        <motion.span
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink px-4 py-1.5 font-display text-[1.05rem] font-bold text-sheet"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25, ease, delay: 0.95 }}
        >
          Pişti
        </motion.span>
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
