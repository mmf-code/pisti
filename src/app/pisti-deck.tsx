"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CardIndex } from "./pisti-pair";

const MARKETS = [
  { name: "Trendyol", logo: "/logos/trendyol.com.png" },
  { name: "Hepsiburada", logo: "/logos/hepsiburada.com.png" },
  { name: "Amazon", logo: "/logos/amazon.com.tr.png" },
  { name: "n11", logo: "/logos/n11.com.png" },
];

const ease = [0.23, 1, 0.32, 1] as const;

function hostOf(value: string): string | null {
  const q = value.trim();
  if (!/^https?:\/\//i.test(q) && !/\.(com|tr|net)(\/|$)/i.test(q)) return null;
  try {
    return new URL(q.startsWith("http") ? q : `https://${q}`).hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

export type DeckHandle = {
  play: () => Promise<void>;
  reset: () => void;
};

type Phase = "idle" | "lift" | "slam" | "done";

export function PistiDeck({ link, ref }: { link: string; ref?: React.Ref<DeckHandle> }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(0);
  const [to, setTo] = useState({ x: 0, y: 0 });
  const [market, setMarket] = useState(0);
  const youRef = useRef<HTMLDivElement>(null);
  const themRef = useRef<HTMLDivElement>(null);
  const landed = useRef<(() => void) | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [canDrag, setCanDrag] = useState(false);
  const host = hostOf(link);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const sync = () => setCanDrag(fine.matches);
    sync();
    fine.addEventListener("change", sync);
    return () => fine.removeEventListener("change", sync);
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (phase !== "idle") return;
    const t = setInterval(() => setMarket((m) => (m + 1) % MARKETS.length), 1400);
    return () => clearInterval(t);
  }, [phase]);

  useImperativeHandle(ref, () => ({
    play: () =>
      new Promise<void>((resolve) => {
        const a = youRef.current;
        const b = themRef.current;
        const box = b?.getBoundingClientRect();
        if (!a || !b || !box || box.bottom < 0 || box.top > window.innerHeight) return resolve();
        setTo({ x: a.offsetLeft - b.offsetLeft + 6, y: a.offsetTop - b.offsetTop + 2 });
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        landed.current = finish;
        timers.current.push(setTimeout(finish, 2500));
        setPhase("lift");
      }),
    reset: () => {
      setPhase("idle");
      setRound((r) => r + 1);
    },
  }));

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
  const m = MARKETS[market];

  return (
    <figure className="relative mx-auto w-full max-w-[380px] select-none" aria-label="Sizin ürününüz ve pazaryerleri">
      <div className="relative h-[330px] sm:h-[360px]">
        <motion.div
          ref={youRef}
          className="playing-card absolute top-8 left-0 flex h-[280px] w-[200px] cursor-grab flex-col p-4 active:cursor-grabbing sm:h-[300px] sm:w-[214px]"
          initial={{ opacity: 0, y: 14, rotate: -7 }}
          animate={phase === "done" ? { opacity: 1, y: [0, 5, 0], rotate: [-7, -9, -7] } : { opacity: 1, y: 0, rotate: -7 }}
          transition={phase === "done" ? { duration: 0.32, ease } : { duration: 0.45, ease }}
          whileHover={phase === "idle" ? { y: -6, rotate: -9 } : undefined}
          drag={canDrag && phase === "idle"}
          dragSnapToOrigin
          whileDrag={{ scale: 1.04, zIndex: 20 }}
        >
          <CardIndex price="?" mono="Siz" />
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="text-sm text-ink-2">Sizin ürününüz</span>
            <span className="mt-1 font-display text-[2.4rem] leading-none font-bold tracking-[-0.03em]">
              <span className="rounded-[6px] bg-marker px-2">? TL</span>
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={host ?? ""}
                className={`mt-2 max-w-full truncate text-sm ${host ? "font-medium" : "text-ink-3"}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease }}
              >
                {host ?? "linkinizi bekliyor"}
              </motion.span>
            </AnimatePresence>
          </div>
          <CardIndex price="?" mono="Siz" flipped />
        </motion.div>

        <motion.div
          ref={themRef}
          className="playing-card absolute top-0 left-[128px] z-10 flex h-[280px] w-[200px] cursor-grab flex-col p-2.5 active:cursor-grabbing sm:left-[150px] sm:h-[300px] sm:w-[214px]"
          style={{ background: "var(--ink)" }}
          initial={{ opacity: 0, x: 70, y: -40, rotate: 18 }}
          animate={themTarget}
          transition={themTransition}
          onAnimationComplete={() => {
            if (phase === "lift") setPhase("slam");
            else if (phase === "slam") {
              setPhase("done");
              timers.current.push(setTimeout(() => landed.current?.(), 550));
            }
          }}
          whileHover={phase === "idle" ? { y: -8, rotate: 3 } : undefined}
          drag={canDrag && phase === "idle"}
          dragSnapToOrigin
          whileDrag={{ scale: 1.04 }}
        >
          <span className="sr-only">Pazaryerleri: {MARKETS.map((x) => x.name).join(", ")}. Fiyat tarama sonrası belli olur.</span>
          <div
            aria-hidden
            className="flex flex-1 flex-col items-center justify-center rounded-[9px] border border-white/20 text-sheet"
            style={{ backgroundImage: "repeating-linear-gradient(45deg, rgb(255 255 255 / 0.06) 0 6px, transparent 6px 12px)" }}
          >
            <span className="flex size-[72px] items-center justify-center overflow-hidden rounded-[16px] bg-sheet shadow-[0_8px_20px_-10px_rgb(0_0_0/0.6)]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={m.logo}
                  src={m.logo}
                  alt=""
                  draggable={false}
                  className="size-11 object-contain"
                  initial={{ opacity: 0, rotateY: 90 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: -90 }}
                  transition={{ duration: 0.22, ease }}
                />
              </AnimatePresence>
            </span>
            <span className="mt-4 font-display text-[2.4rem] leading-none font-bold">? TL</span>
            <span className="mt-2 text-sm font-medium">{m.name}</span>
            <span className="text-sm text-white/60">ve diğer pazaryerleri</span>
          </div>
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
          </div>
        )}

        <AnimatePresence>
          {phase === "done" && (
            <motion.span
              className="absolute bottom-3 left-[100px] z-30 -translate-x-1/2 rounded-full sm:left-[107px] bg-ink px-5 py-2 font-display text-[1.3rem] font-bold text-sheet"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: [0.4, 1.3, 1] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease }}
              role="status"
            >
              Pişti!
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </figure>
  );
}
