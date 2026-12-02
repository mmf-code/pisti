"use client";

import { useCallback, useRef, useState } from "react";
import type { HeroPair } from "@/lib/examples";
import type { Market } from "@/lib/hero";
import { LinkBar } from "./link-bar";
import { PistiPair, type TableHandle } from "./pisti-pair";

export function Hero({ pair, pool, offers }: { pair: HeroPair | null; pool: Market[]; offers: number }) {
  const [link, setLink] = useState("");
  const table = useRef<TableHandle>(null);
  const beforeStart = useCallback(async () => {
    await table.current?.play();
    return true;
  }, []);

  return (
    <>
      <div className="min-w-0">
        <p className="mb-4 text-[0.95rem] font-semibold text-ink-2">Kendi sitesinden satan markalar için</p>
        <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.035em]">
          Ürününüz pazaryerinde <br className="hidden sm:block" />
          kiminle pişti?
        </h1>
        <p className="mt-5 max-w-[46ch] text-[1.15rem] text-ink-2">
          Kendi sitenizdeki ürün linkini verin. Aynı ürünü kim kaça satıyor, müşteriler ne diyor, sayfanıza ne yazmalı: bir dakikada görün.
        </p>
        <div className="mt-9 max-w-[640px]">
          <LinkBar variant="hero" onValueChange={setLink} beforeStart={beforeStart} />
        </div>
      </div>
      {pair && <PistiPair ref={table} pair={pair} pool={pool} offers={offers} link={link} />}
    </>
  );
}
