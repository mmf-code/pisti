"use client";

import { motion, useReducedMotion } from "motion/react";

const YOU = { site: "arzum.com.tr", label: "Sizin sayfanız", price: "3.299 TL" };
const THEM = { site: "Hepsiburada", seller: "Med Shop", price: "1.684 TL", logo: "/logos/hepsiburada.com.png" };

export function PistiPair() {
  const reduce = useReducedMotion();
  const ease = [0.23, 1, 0.32, 1] as const;

  return (
    <figure className="relative mx-auto w-full max-w-[380px] select-none" aria-label="Örnek sonuç">
      <div className="relative h-[330px] sm:h-[360px]">
        <motion.div
          className="playing-card absolute top-8 left-0 flex h-[280px] w-[200px] flex-col p-4 sm:h-[300px] sm:w-[214px]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, rotate: -7 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, rotate: -7 }}
          transition={{ duration: 0.45, ease }}
        >
          <CardIndex price={YOU.price} mono="Siz" />
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="text-sm text-ink-2">{YOU.label}</span>
            <span className="mt-1 font-display text-[2.1rem] leading-none font-bold tracking-[-0.03em]">
              <span className="rounded-[6px] bg-marker px-1.5">{YOU.price}</span>
            </span>
            <span className="mt-2 text-sm font-medium">{YOU.site}</span>
          </div>
          <CardIndex price={YOU.price} mono="Siz" flipped />
        </motion.div>

        <motion.div
          className="playing-card absolute top-0 left-[128px] flex sm:left-[150px] h-[280px] w-[200px] flex-col p-4 sm:h-[300px] sm:w-[214px]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 70, y: -40, rotate: 18 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0, y: 0, rotate: 6 }}
          transition={reduce ? { duration: 0.3, delay: 0.2 } : { type: "spring", stiffness: 260, damping: 24, delay: 0.45 }}
        >
          <CardIndex price={THEM.price} logo={THEM.logo} />
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <img src={THEM.logo} alt="" className="h-9 w-9 object-contain" />
            <span className="mt-3 font-display text-[2.1rem] leading-none font-bold tracking-[-0.03em]">{THEM.price}</span>
            <span className="mt-2 text-sm font-medium">{THEM.site}</span>
            <span className="text-sm text-ink-2">{THEM.seller}</span>
          </div>
          <CardIndex price={THEM.price} logo={THEM.logo} flipped />
        </motion.div>

        <motion.span
          className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink px-4 py-1.5 font-display text-[1.05rem] font-bold text-sheet"
          initial={{ opacity: 0, scale: reduce ? 1 : 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25, ease, delay: reduce ? 0.3 : 0.95 }}
        >
          Pişti
        </motion.span>
      </div>
      <figcaption className="mt-4 text-[0.92rem] leading-relaxed text-ink-2">
        Örnek, 2 Aralık: Arzum Okka Minio kendi sitesinde 3.299 TL. Pazaryerlerinde 14 satıcı aynı ürünü daha ucuza satıyor, ortanca 1.745 TL.
      </figcaption>
    </figure>
  );
}

function CardIndex({ price, mono, logo, flipped }: { price: string; mono?: string; logo?: string; flipped?: boolean }) {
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
