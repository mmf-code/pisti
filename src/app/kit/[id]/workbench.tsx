"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { threadOf } from "@/lib/agent-scene";
import type { Kit, StepId } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";
import { marketView, stepPhase } from "@/lib/view";
import { AgentPuck, useAgentScene } from "./parts/agent-table";
import { ASK_TOGGLE_ID, AskPanel } from "./parts/ask-panel";
import { CopyPanel } from "./parts/copy-panel";
import { isLive, totalMs, type InsightRef } from "./parts/format";
import { KitchenDrawer, useKitchenOpen } from "./parts/kitchen-drawer";
import { LiveStage } from "./parts/live-stage";
import { MarketChart, MarketPanel, OfferRows, type PriceMove } from "./parts/market-panel";
import { Icon } from "./parts/icons";
import { MediaPanel } from "./parts/media-panel";
import { PanelWindow } from "./parts/panel-window";
import { SignalsStrip } from "./parts/signals-strip";
import { TopBar } from "./parts/top-bar";
import { VoiceBars } from "./parts/voice-bars";
import { VoicePanel } from "./parts/voice-panel";

const POLL_MS = 1500;

export function Workbench({ initial }: { initial: Kit }) {
  const [kit, setKit] = useState(initial);
  const [given, setGiven] = useState(initial);
  if (initial !== given) {
    setGiven(initial);
    setKit(initial);
  }
  const [now, setNow] = useState(initial.updatedAt);
  const [selected, setSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<InsightRef | null>(null);
  const [kitchenOpen, setKitchenOpen] = useKitchenOpen();
  const [askOpen, setAskOpen] = useState(false);
  const [win, setWin] = useState<"market" | "voice" | null>(null);
  const closeAsk = useCallback(() => {
    setAskOpen(false);
    requestAnimationFrame(() => document.getElementById(ASK_TOGGLE_ID)?.focus());
  }, []);
  const [opened, setOpened] = useState(false);
  const focusView = kit.status === "running" && !opened;
  const [seed, setSeed] = useState<{ n: number; text: string } | null>(null);
  const askAboutPrice = (move: PriceMove) => {
    const tl = `${Math.round(move.price).toLocaleString("tr-TR")} TL`;
    const text =
      move.kind === "raise"
        ? `Fiyatım pazarın ortancasının altında. Pişti %${move.pct} zamla ${tl} öneriyor. Bu zammı yapmalı mıyım, neden? Pazar ve yorumlar ne diyor?`
        : `Fiyatım pazarın ortancasının üstünde. Pişti %${move.pct} kuponla ${tl} öneriyor. İndirim ya da kupon yapmalı mıyım, neden? Pazar ve yorumlar ne diyor?`;
    setSeed((s) => ({ n: (s?.n ?? 0) + 1, text }));
    setAskOpen(true);
  };
  const live = isLive(kit);
  const scene = useAgentScene(kit, now);
  const thread = useMemo(() => threadOf(kit, siteMeta), [kit]);
  const [seen, setSeen] = useState(() => threadOf(initial, siteMeta).length);
  if (askOpen && seen !== thread.length) setSeen(thread.length);

  useEffect(() => {
    if (!live) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const res = await fetch(`/api/kits/${kit.id}`, { cache: "no-store" });
        if (res.ok && !stopped) setKit(await res.json());
      } catch {
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, POLL_MS);
    const clock = setInterval(() => setNow(Date.now()), 200);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(clock);
    };
  }, [live, kit.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const market = useMemo(() => marketView(kit), [kit]);
  const step = (id: StepId) => kit.steps.find((s) => s.id === id)!;
  const discover = step("discover");
  const marketStep = discover.status === "failed" ? discover : step("sources");
  const phase = (id: StepId) => stepPhase(step(id), live);

  return (
    <div className="flex min-h-dvh flex-col bg-paper min-[1100px]:h-dvh min-[1100px]:overflow-hidden">
      <TopBar kit={kit} live={live} elapsed={totalMs(kit, now)} />
      {!live && kit.status === "failed" && (
        <div role="status" className="mx-3 mt-3 flex flex-none flex-wrap items-baseline gap-x-3 gap-y-1 rounded-[12px] border border-complaint/40 bg-sheet px-4 py-2.5 text-[0.88rem] sm:mx-4">
          <b className="text-complaint">Tarama yarıda kaldı.</b>
          <span className="text-ink-2">Okunabilen kısım aşağıda. Linki yukarıdan yeniden taratabilirsiniz.</span>
          {kit.errors.length > 0 && <span className="basis-full font-mono text-[0.75rem] break-words text-ink-3">{kit.errors.join("; ")}</span>}
        </div>
      )}
      {kit.product?.fromLink && (
        <p role="note" className="mx-3 mt-3 flex-none rounded-[12px] border border-rule bg-sheet px-4 py-2.5 text-[0.88rem] text-ink-2 sm:mx-4">
          Bu sayfanın fiyatı okunamadı. Bilgi, fotoğraf ve yorumlar eşleşen sitelerden alındı.
        </p>
      )}
      {focusView ? (
        <LiveStage kit={kit} scene={scene} market={market} marketStep={marketStep} marketPhase={stepPhase(marketStep, live)} onOpen={() => setOpened(true)} />
      ) : (
      <main className="grid flex-1 grid-cols-1 gap-4 p-3 max-[1099px]:pb-28 sm:p-4 sm:max-[1099px]:pb-28 min-[1100px]:min-h-0 min-[1100px]:grid-cols-[minmax(420px,41%)_minmax(0,1fr)]">
        <div className="scroll-quiet scroll-fade flex min-w-0 flex-col gap-4 min-[1100px]:min-h-0 min-[1100px]:overflow-auto min-[1100px]:pb-12">
          <MediaPanel
            kit={kit}
            scene={scene}
            live={live}
            imagePhase={phase("image")}
            videoPhase={phase("video")}
            imageNote={step("image").note}
            videoNote={step("video").note}
          />
          <CopyPanel
            kit={kit}
            step={step("copy")}
            phase={phase("copy")}
            fixesPhase={kit.steps.some((s) => s.id === "fixes") ? phase("fixes") : undefined}
            market={market}
            onHover={setHighlight}
          />
        </div>
        <div className="scroll-quiet scroll-fade flex min-w-0 flex-col gap-4 max-[1099px]:order-first min-[1100px]:min-h-0 min-[1100px]:overflow-auto min-[1100px]:pb-16">
          <MarketPanel kit={kit} step={marketStep} phase={stepPhase(marketStep, live)} market={market} selected={selected} onSelect={setSelected} onExpand={() => setWin("market")} onAskAgent={askAboutPrice} />
          <SignalsStrip kit={kit} step={kit.steps.find((s) => s.id === "signals")} phase={stepPhase(kit.steps.find((s) => s.id === "signals"), live)} />
          <div className="flex flex-none flex-col min-[1100px]:h-[calc(100dvh-9.5rem)] min-[1100px]:min-h-[520px]">
            <VoicePanel
              kit={kit}
              step={step("analysis")}
              phase={phase("analysis")}
              selected={selected}
              onSelect={setSelected}
              highlight={highlight}
              actions={
                kit.voice && (
                  <button type="button" onClick={() => setWin("voice")} className="btn btn-line h-[30px] min-h-0 gap-1.5 px-3 text-[0.8rem] text-ink">
                    <Icon name="expand" className="h-[15px] w-[15px]" />
                    Tam ekran
                  </button>
                )
              }
            />
          </div>
        </div>
      </main>
      )}
      <PanelWindow open={win === "market"} onClose={() => setWin(null)} title="Pazar: bütün teklifler" note={market ? `${market.rows.length} satır, ${market.keptCount} teklif grafikte` : undefined}>
        {market && (
          <div className="mx-auto max-w-[1180px] space-y-5">
            <section aria-label="Fiyat grafiği" className="rounded-[14px] border border-rule bg-sheet px-4 pt-2 pb-4 sm:px-6">
              <MarketChart market={market} selected={selected} onSelect={setSelected} roomy />
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.78rem] text-ink-2">
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-2 rounded-[2px] border border-ink bg-marker" aria-hidden /> Sizin sayfanız
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-2 rounded-[2px] bg-praise" aria-hidden /> En ucuz
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-2 rounded-[2px] bg-ink" aria-hidden /> Stokta
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-2 rounded-[2px] border border-ink-3 bg-sheet" aria-hidden /> Tükendi
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-2 rounded-[2px] bg-ink-3" aria-hidden /> Stok bilinmiyor
                </span>
                <span>Aynı fiyattakiler yelpaze gibi açılır.</span>
              </p>
            </section>
            <section aria-label="Teklif listesi" className="rounded-[14px] border border-rule bg-sheet px-4 py-3 sm:px-6">
              <h3 className="mb-1 text-[1rem] font-bold">Teklif listesi</h3>
              <OfferRows market={market} selected={selected} onSelect={setSelected} />
            </section>
          </div>
        )}
      </PanelWindow>
      <PanelWindow open={win === "voice"} onClose={() => setWin(null)} title="Müşteri sesi" note={kit.voice ? `${kit.voice.reviewCount} yorum okundu` : undefined}>
        {kit.voice && (
          <div className="mx-auto flex max-w-[1280px] flex-col gap-5">
            <VoiceBars voice={kit.voice} />
            <div className="flex min-h-[70dvh] flex-col">
              <VoicePanel kit={kit} step={step("analysis")} phase={phase("analysis")} selected={selected} onSelect={setSelected} highlight={null} />
            </div>
          </div>
        )}
      </PanelWindow>
      <AgentPuck id={ASK_TOGGLE_ID} scene={scene} unread={Math.max(0, thread.length - seen)} hidden={askOpen} onOpen={() => setAskOpen(true)} />
      <KitchenDrawer kit={kit} live={live} now={now} open={kitchenOpen} onOpen={setKitchenOpen} />
      <AskPanel kit={kit} scene={scene} thread={thread} kitNow={now} open={askOpen} onClose={closeAsk} seed={seed} />
    </div>
  );
}
