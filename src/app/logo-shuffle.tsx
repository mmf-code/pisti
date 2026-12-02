"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Market } from "@/lib/hero";

export function LogoShuffle({ markets, fast, start = 0 }: { markets: Market[]; fast: boolean; start?: number }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(start);
  const quick = fast && !reduce;

  useEffect(() => {
    if (markets.length < 2) return;
    const t = setInterval(() => setI((n) => n + 1), quick ? 75 : fast ? 500 : 1400);
    return () => clearInterval(t);
  }, [quick, fast, markets.length]);

  if (!markets.length) return null;
  const at = (k: number) => markets[(((i + k) % markets.length) + markets.length) % markets.length];

  if (quick) {
    return (
      <span className="relative block h-full w-full overflow-hidden" aria-hidden>
        {[-1, 0, 1].map((k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={k}
            src={at(k).logo}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain p-[14%]"
            style={{ transform: `translateY(${k * 46}%) scale(${k === 0 ? 1 : 0.92})`, opacity: k === 0 ? 0.9 : 0.5, filter: `blur(${k === 0 ? 0.6 : 1.6}px)` }}
          />
        ))}
      </span>
    );
  }
  return (
    <span className="relative block h-full w-full" aria-hidden>
      <AnimatePresence mode="wait" initial={false}>
        <motion.img
          key={at(0).logo}
          src={at(0).logo}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain p-[14%]"
          initial={{ opacity: 0, rotateY: 90 }}
          animate={{ opacity: 1, rotateY: 0 }}
          exit={{ opacity: 0, rotateY: -90 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        />
      </AnimatePresence>
    </span>
  );
}
