"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Market } from "@/lib/hero";
import { LogoShuffle } from "./logo-shuffle";

const Ctx = createContext<{ cover: () => Promise<void> }>({ cover: async () => undefined });

export const useCurtain = () => useContext(Ctx);

const DOWN_MS = 260;
const GIVE_UP_MS = 8000;

export function CurtainProvider({ markets, children }: { markets: Market[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const [from, setFrom] = useState<string | null>(null);
  const down = from !== null && from === pathname;

  const cover = useCallback(() => {
    setFrom(window.location.pathname);
    return new Promise<void>((resolve) => setTimeout(resolve, DOWN_MS));
  }, []);

  useEffect(() => {
    if (!down) return;
    const t = setTimeout(() => setFrom(null), GIVE_UP_MS);
    return () => clearTimeout(t);
  }, [down]);

  return (
    <Ctx.Provider value={{ cover }}>
      {children}
      <AnimatePresence>
        {down && (
          <motion.div
            key="curtain"
            role="status"
            aria-label="Tarama başlıyor"
            className="fixed inset-0 z-[100] grid place-items-center bg-paper"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.23, 1, 0.32, 1] } }}
            transition={{ duration: DOWN_MS / 1000, ease: [0.23, 1, 0.32, 1] }}
          >
            <motion.div
              className="flex flex-col items-center"
              initial={{ scale: 0.92, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 1.06, transition: { duration: 0.45 } }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              <span className="card-back grid h-[232px] w-[166px] place-items-center rounded-[14px] border border-ink shadow-[inset_0_0_0_5px_var(--kitchen),inset_0_0_0_6px_rgb(223_229_224/0.35),0_24px_40px_-22px_rgb(23_32_27/0.7)]">
                <span className="block h-[92px] w-[92px] overflow-hidden rounded-[20px] bg-sheet">
                  <LogoShuffle markets={markets} fast />
                </span>
              </span>
              <span className="mt-5 font-display text-[1.25rem] font-bold">Pazaryerleri karılıyor</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
