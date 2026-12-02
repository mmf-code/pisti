"use client";

import { useCallback, useRef, useState } from "react";
import { LinkBar } from "@/app/link-bar";
import { PistiDeck, type DeckHandle } from "@/app/pisti-deck";

export function HeroPreview() {
  const [link, setLink] = useState("");
  const [played, setPlayed] = useState(false);
  const deck = useRef<DeckHandle>(null);

  const beforeStart = useCallback(async () => {
    await deck.current?.play();
    setPlayed(true);
    return false;
  }, []);

  return (
    <section className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20">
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
      <div>
        <PistiDeck ref={deck} link={link} />
        {played && (
          <p className="mt-3 text-center text-sm text-ink-2">
            Provada tarama başlamaz.{" "}
            <button
              type="button"
              className="font-semibold text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
              onClick={() => {
                deck.current?.reset();
                setPlayed(false);
              }}
            >
              Tekrar dağıt
            </button>
          </p>
        )}
      </div>
    </section>
  );
}
