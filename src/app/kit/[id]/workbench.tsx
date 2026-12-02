"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { threadOf } from "@/lib/agent-scene";
import { caseAnswers } from "@/lib/answers";
import type { Kit, StepId } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";
import { fixesOf, marketView, stepPhase } from "@/lib/view";
import { AgentPuck, useAgentScene } from "./parts/agent-table";
import { AnswersStrip } from "./parts/answers-strip";
import { ASK_TOGGLE_ID, AskPanel, type AskHandle } from "./parts/ask-panel";
import { CopyPanel } from "./parts/copy-panel";
import { isLive, totalMs, type InsightRef } from "./parts/format";
import { KitchenDrawer, useKitchenOpen } from "./parts/kitchen-drawer";
import { LiveStage } from "./parts/live-stage";
import { MarketChart, MarketPanel, OfferRows, type PriceMove } from "./parts/market-panel";
import { Icon } from "./parts/icons";
import { MediaPanel } from "./parts/media-panel";
import { PageCoach } from "./parts/page-coach";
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
  const [planShown, setPlanShown] = useState(false);
  const askAboutPrice = (move: PriceMove) => {
    const tl = `${Math.round(move.price).toLocaleString("tr-TR")} TL`;
    const text =
      move.kind === "raise"
        ? `Fiyatım pazarın ortancasının altında. Pişti %${move.pct} zamla ${tl} öneriyor. Bu zammı yapmalı mıyım, neden? Pazar ve yorumlar ne diyor?`
        : `Fiyatım pazarın ortancasının üstünde. Pişti %${move.pct} kuponla ${tl} öneriyor. İndirim ya da kupon yapmalı mıyım, neden? Pazar ve yorumlar ne diyor?`;
    setSeed((s) => ({ n: (s?.n ?? 0) + 1, text }));
    setAskOpen(true);
  };
  const askRef = useRef<AskHandle>(null);
  const askCoach = (question: string) => {
    setAskOpen(true);
    askRef.current?.send(question);
  };
  const [zone, setZone] = useState<1 | 2 | 3 | null>(null);
  const zoneTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const goTo = (n: 1 | 2 | 3) => {
    setZone(n);
    clearTimeout(zoneTimer.current);
    zoneTimer.current = setTimeout(() => setZone(null), 1600);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`soru-${n}`)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  };
  const zoneRing = (n: 1 | 2 | 3) => `scroll-mt-3 rounded-[14px] transition-shadow duration-300 ${zone === n ? "shadow-[0_0_0_2px_var(--ink)]" : ""}`;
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
  const answers = useMemo(() => caseAnswers(kit, live), [kit, live]);
  const noAgent = kit.status !== "running" && !kit.corpus;
  const askBlocked = kit.status === "running" ? "Tarama bitince ajana sorabilirsiniz." : null;
  const step = (id: StepId) => kit.steps.find((s) => s.id === id)!;
  const discover = step("discover");
  const marketStep = discover.status === "failed" ? discover : step("sources");
  const phase = (id: StepId) => stepPhase(step(id), live);

  return (
    <div className="flex min-h-dvh flex-col bg-paper min-[1100px]:h-dvh min-[1100px]:overflow-hidden">
      <TopBar kit={kit} live={live} elapsed={totalMs(kit, now)} />
      {!focusView && <AnswersStrip answers={answers} layout="strip" onGo={goTo} active={zone} />}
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
        <LiveStage kit={kit} scene={scene} answers={answers} onOpen={() => setOpened(true)} />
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
          <div id="soru-3" className={`flex-none empty:hidden ${zoneRing(3)}`}>
            <PageCoach
              kit={kit}
              fixes={fixesOf(kit)}
              phase={kit.steps.some((s) => s.id === "fixes") ? phase("fixes") : undefined}
              askBlocked={askBlocked}
              onAsk={noAgent ? undefined : askCoach}
              onHover={setHighlight}
            />
          </div>
          <CopyPanel kit={kit} step={step("copy")} phase={phase("copy")} market={market} />
        </div>
        <div className="scroll-quiet scroll-fade flex min-w-0 flex-col gap-4 max-[1099px]:order-first min-[1100px]:min-h-0 min-[1100px]:overflow-auto min-[1100px]:pb-16 min-[1100px]:[container-type:size]">
          <div id="soru-1" className={`flex-none ${zoneRing(1)}`}>
            <MarketPanel kit={kit} step={marketStep} phase={stepPhase(marketStep, live)} market={market} selected={selected} onSelect={setSelected} onExpand={() => setWin("market")} onAskAgent={noAgent ? undefined : askAboutPrice} planShown={planShown} onShowPlan={setPlanShown} />
          </div>
          <div id="soru-2" className={`flex flex-none flex-col gap-4 ${zoneRing(2)}`}>
          <SignalsStrip kit={kit} step={kit.steps.find((s) => s.id === "signals")} phase={stepPhase(kit.steps.find((s) => s.id === "signals"), live)} />
          <div className="flex flex-none flex-col min-[1100px]:h-[100cqh] min-[1100px]:min-h-[520px]">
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
        </div>
      </main>
      )}
      <PanelWindow open={win === "market"} onClose={() => setWin(null)} title="Pazar: bütün teklifler" note={market ? `${market.rows.length} satır, ${market.keptCount} teklif grafikte` : undefined}>
        {market && (
          <div className="mx-auto max-w-[1180px] space-y-5">
            <section aria-label="Fiyat grafiği" className="rounded-[14px] border border-rule bg-sheet px-4 pt-2 pb-4 sm:px-6">
              <MarketChart market={market} selected={selected} onSelect={setSelected} roomy planShown={planShown} onShowPlan={setPlanShown} />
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
      <AgentPuck id={ASK_TOGGLE_ID} scene={scene} unread={Math.max(0, thread.length - seen)} hidden={askOpen || noAgent} onOpen={() => setAskOpen(true)} />
      <KitchenDrawer kit={kit} live={live} now={now} open={kitchenOpen} onOpen={setKitchenOpen} />
      <AskPanel ref={askRef} kit={kit} scene={scene} thread={thread} kitNow={now} open={askOpen} onClose={closeAsk} seed={seed} />
    </div>
  );
}
