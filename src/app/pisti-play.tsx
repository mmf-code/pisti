"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion } from "motion/react";
import type { HeroPair } from "@/lib/examples";
import { CardIndex } from "./pisti-pair";

const tl = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} TL`;
const ease = [0.23, 1, 0.32, 1] as const;

type Phase = "idle" | "lift" | "slam" | "done";

export function PistiPlay({ pair }: { pair: HeroPair }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(0);
  const [to, setTo] = useState({ x: 0, y: 0 });
  const youRef = useRef<HTMLDivElement>(null);
  const themRef = useRef<HTMLDivElement>(null);
  const you = tl(pair.you.price);
  const them = tl(pair.them.price);
  const gap = pair.you.price - pair.them.price;
  const busy = phase === "lift" || phase === "slam";

  function play() {
    if (busy) return;
    if (phase === "done") {
      setPhase("idle");
      setRound((r) => r + 1);
      return;
    }
    const a = youRef.current;
    const b = themRef.current;
    if (a && b) setTo({ x: a.offsetLeft - b.offsetLeft + 6, y: a.offsetTop - b.offsetTop + 2 });
    setPhase("lift");
  }

  const themTarget = {
    idle: { opacity: 1, x: 0, y: 0, rotate: 6, scale: 1 },
    lift: { opacity: 1, x: to.x * 0.35, y: -38, rotate: -1, scale: 1.06 },
    slam: { opacity: 1, x: to.x, y: to.y, rotate: -4, scale: 1 },
    done: { opacity: 1, x: to.x, y: to.y, rotate: -4, scale: 1 },
  }[phase];
  const themTransition =
    phase === "lift"
      ? { duration: 0.3, ease }
      : phase === "slam"
        ? { type: "spring" as const, stiffness: 700, damping: 32 }
        : { type: "spring" as const, stiffness: 260, damping: 24, delay: round === 0 ? 0.45 : 0 };

  return (
    <figure className="relative mx-auto w-full max-w-[380px] select-none" aria-label="Örnek sonuç">
      <div className="relative h-[330px] sm:h-[360px]">
        <motion.div
          ref={youRef}
          className="playing-card absolute top-8 left-0 flex h-[280px] w-[200px] cursor-grab flex-col p-4 active:cursor-grabbing sm:h-[300px] sm:w-[214px]"
          initial={{ opacity: 0, y: 14, rotate: -7 }}
          animate={phase === "done" ? { opacity: 1, y: [0, 5, 0], rotate: [-7, -9, -7] } : { opacity: 1, y: 0, rotate: -7 }}
          transition={phase === "done" ? { duration: 0.32, ease } : { duration: 0.45, ease }}
          whileHover={phase === "idle" ? { y: -6, rotate: -9 } : undefined}
          drag={phase === "idle"}
          dragSnapToOrigin
          whileDrag={{ scale: 1.04, zIndex: 20 }}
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
          ref={themRef}
          className="playing-card absolute top-0 left-[128px] z-10 flex h-[280px] w-[200px] cursor-grab flex-col p-4 active:cursor-grabbing sm:left-[150px] sm:h-[300px] sm:w-[214px]"
          initial={{ opacity: 0, x: 70, y: -40, rotate: 18 }}
          animate={themTarget}
          transition={themTransition}
          onAnimationComplete={() => {
            if (phase === "lift") setPhase("slam");
            else if (phase === "slam") setPhase("done");
          }}
          whileHover={phase === "idle" ? { y: -8, rotate: 3 } : undefined}
          drag={phase === "idle"}
          dragSnapToOrigin
          whileDrag={{ scale: 1.04 }}
        >
          <CardIndex price={them} logo={pair.them.logo} />
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            {pair.them.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pair.them.logo} alt="" draggable={false} className="h-9 w-9 object-contain" />
            )}
            <span className="mt-3 font-display text-[2.1rem] leading-none font-bold tracking-[-0.03em]">{them}</span>
            <span className="mt-2 text-sm font-medium">{pair.them.shop}</span>
            {pair.them.seller && <span className="text-sm text-ink-2">{pair.them.seller}</span>}
          </div>
          <CardIndex price={them} logo={pair.them.logo} flipped />
        </motion.div>

        {phase === "done" && (
          <div className="pointer-events-none absolute top-[172px] left-[100px] z-20 sm:top-[182px] sm:left-[107px]" aria-hidden>
            {Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * Math.PI * 2;
              return (
                <motion.span
                  key={i}
                  className="absolute h-[3px] w-4 rounded-full bg-ink"
                  style={{ rotate: `${(a * 180) / Math.PI}deg` }}
                  initial={{ x: 0, y: 0, opacity: 1, scaleX: 0.4 }}
                  animate={{ x: Math.cos(a) * 150, y: Math.sin(a) * 175, opacity: 0, scaleX: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              );
            })}
            {gap > 0 && (
              <motion.span
                className="absolute top-[-62px] -translate-x-1/2 -translate-y-1/2 rounded-[8px] border-[3px] border-complaint bg-sheet px-3 py-1.5 text-center font-display text-[1.15rem] leading-tight font-bold whitespace-nowrap text-complaint"
                initial={{ opacity: 0, scale: 2.2, rotate: -14 }}
                animate={{ opacity: 1, scale: 1, rotate: -10 }}
                transition={{ type: "spring", stiffness: 500, damping: 22, delay: 0.12 }}
              >
                {tl(gap)} ucuz
                <span className="block text-[0.72rem] font-semibold tracking-wide">{pair.them.shop.toLocaleUpperCase("tr-TR")} ALDI</span>
              </motion.span>
            )}
          </div>
        )}

        <motion.button
          type="button"
          onClick={play}
          disabled={busy}
          aria-label={phase === "done" ? "Kartları yeniden dağıt" : "Pişti hamlesini oynat"}
          className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2 cursor-pointer rounded-full bg-ink px-4 py-1.5 font-display text-[1.05rem] font-bold whitespace-nowrap text-sheet outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={phase === "done" ? { opacity: 1, scale: [1, 1.3, 1] } : { opacity: 1, scale: 1 }}
          transition={phase === "done" ? { duration: 0.35, ease } : { duration: 0.25, ease, delay: round === 0 ? 0.95 : 0 }}
          whileHover={busy ? undefined : { scale: 1.06 }}
          whileTap={busy ? undefined : { scale: 0.94 }}
        >
          {phase === "done" ? "Pişti! Tekrar dağıt" : "Pişti"}
        </motion.button>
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
