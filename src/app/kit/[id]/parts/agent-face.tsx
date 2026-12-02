"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import type { Mood } from "@/lib/agent-scene";

const INK = "#17201b";
const YELLOW = "#f4db4a";
const EASE = [0.23, 1, 0.32, 1] as const;

type Eye = { scaleY: number | number[]; scaleX?: number; transition?: object };
const blink = (open: number, every: number): Eye => ({
  scaleY: [open, open, 0.12, open],
  transition: { duration: every, times: [0, 0.9, 0.95, 1], repeat: Infinity, ease: "easeInOut" },
});

const EYES: Record<Mood, { left: Eye; right: Eye }> = {
  idle: { left: blink(1, 4.6), right: blink(1, 4.6) },
  reading: { left: blink(1, 3.4), right: blink(1, 3.4) },
  thinking: { left: { scaleY: 0.42 }, right: { scaleY: 0.42 } },
  creating: { left: { scaleY: 1.2, scaleX: 1.2 }, right: { scaleY: 1.2, scaleX: 1.2 } },
  error: { left: { scaleY: 0.3 }, right: { scaleY: 1 } },
  retry: {
    left: { scaleY: [0.55, 0.55, 0.1, 0.55, 0.1, 0.55], transition: { duration: 1.6, times: [0, 0.6, 0.68, 0.76, 0.84, 0.92], repeat: Infinity } },
    right: { scaleY: [0.55, 0.55, 0.1, 0.55, 0.1, 0.55], transition: { duration: 1.6, times: [0, 0.6, 0.68, 0.76, 0.84, 0.92], repeat: Infinity } },
  },
  done: { left: { scaleY: 0, scaleX: 0 }, right: { scaleY: 0, scaleX: 0 } },
};

type Mouth = "smile" | "flat" | "round" | "frown";
const MOUTH: Record<Mood, Mouth | null> = { idle: "smile", reading: "smile", thinking: "flat", creating: "round", error: "frown", retry: "flat", done: null };

export function AgentFace({ mood, gazeX, gazeY, nod, size = 76 }: { mood: Mood; gazeX: MotionValue<number>; gazeY: MotionValue<number>; nod: number; size?: number }) {
  const lean = useTransform(gazeX, (v) => v * 6);
  const leanX = useTransform(gazeX, (v) => v * 1.4);
  const leanY = useTransform(gazeY, (v) => v * 1.4);
  const lookX = useTransform(gazeX, (v) => v * 1.7);
  const lookY = useTransform(gazeY, (v) => v * 1.5);
  const bob = useMotionValue(0);

  useEffect(() => {
    if (nod === 0) return;
    const controls = animate(bob, [0, 2, 0], { duration: 0.36, ease: EASE });
    return () => controls.stop();
  }, [nod, bob]);

  const mouth = MOUTH[mood];
  const done = mood === "done";

  return (
    <motion.svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden
      style={{ overflow: "visible", y: bob }}
      animate={mood === "error" ? { x: [0, -1.8, 1.8, -1, 0] } : mood === "thinking" ? { rotate: -4, x: 0 } : { rotate: 0, x: 0 }}
      transition={{ duration: mood === "error" ? 0.4 : 0.5, ease: EASE }}
    >
      <motion.rect
        x="9" y="12" width="30" height="40" rx="5" stroke={INK} strokeWidth="3.5"
        initial={false}
        animate={done ? { rotate: [-24, -13], x: [-5, 0] } : { rotate: -13, x: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
      />
      <motion.g style={{ rotate: lean, x: leanX, y: leanY }}>
        <g transform="rotate(9 41 30)">
          <rect x="26" y="9" width="30" height="42" rx="5" fill={INK} />
          <motion.g style={{ x: lookX, y: lookY }}>
          <motion.g
            fill={YELLOW}
            initial={false}
            animate={mood === "thinking" ? { x: [-1.6, 1.6] } : { x: 0 }}
            transition={mood === "thinking" ? { duration: 1.5, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } : { duration: 0.3 }}
          >
            <motion.rect x="34" y="23" width="4" height="9" rx="2" initial={false} animate={{ scaleX: 1, ...EYES[mood].left }} transition={EYES[mood].left.transition ?? { duration: 0.28, ease: EASE }} />
            <motion.rect x="44" y="23" width="4" height="9" rx="2" initial={false} animate={{ scaleX: 1, ...EYES[mood].right }} transition={EYES[mood].right.transition ?? { duration: 0.28, ease: EASE }} />
            <Shape show={mouth === "smile"}><path d="M38 36h6l-3 3z" /></Shape>
            <Shape show={mouth === "flat"}><rect x="38" y="36.6" width="6" height="1.8" rx="0.9" /></Shape>
            <Shape show={mouth === "round"}><circle cx="41" cy="37.6" r="2.3" /></Shape>
            <Shape show={mouth === "frown"}><path d="M38 39h6l-3-3z" /></Shape>
          </motion.g>
          </motion.g>
          <motion.path
            d="m41 21 7 10-7 10-7-10z"
            fill={YELLOW}
            initial={false}
            animate={done ? { scale: 1, opacity: 1, rotate: 0 } : { scale: 0, opacity: 0, rotate: -40 }}
            transition={done ? { type: "spring", stiffness: 260, damping: 16, delay: 0.18 } : { duration: 0.15 }}
          />
        </g>
      </motion.g>
    </motion.svg>
  );
}

function Shape({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: show ? 1 : 0, scale: show ? 1 : 0.4 }} transition={{ duration: 0.2, ease: EASE }}>
      {children}
    </motion.g>
  );
}
