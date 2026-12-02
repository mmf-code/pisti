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
import { MarketPanel } from "./parts/market-panel";
import { MediaPanel } from "./parts/media-panel";
import { SignalsStrip } from "./parts/signals-strip";
import { TopBar } from "./parts/top-bar";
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
  const closeAsk = useCallback(() => {
    setAskOpen(false);
    document.getElementById(ASK_TOGGLE_ID)?.focus();
  }, []);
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
      <TopBar kit={kit} live={live} elapsed={totalMs(kit, now)} askOpen={askOpen} onAsk={(v) => (v ? setAskOpen(true) : closeAsk())} />
      {!live && kit.status === "failed" && (
        <div role="status" className="mx-3 mt-3 flex flex-none flex-wrap items-baseline gap-x-3 gap-y-1 rounded-[12px] border border-complaint/40 bg-sheet px-4 py-2.5 text-[0.88rem] sm:mx-4">
          <b className="text-complaint">Tarama yarıda kaldı.</b>
          <span className="text-ink-2">Okunabilen kısım aşağıda. Linki yukarıdan yeniden taratabilirsiniz.</span>
          {kit.errors.length > 0 && <span className="basis-full font-mono text-[0.75rem] break-words text-ink-3">{kit.errors.join("; ")}</span>}
        </div>
      )}
      {kit.product?.fromLink && (
        <p role="note" className="mx-3 mt-3 flex-none rounded-[12px] border border-rule bg-sheet px-4 py-2.5 text-[0.88rem] text-ink-2 sm:mx-4">
          Bu mağazanın sayfası yalnızca tarayıcıda yükleniyor, fiyatı okunamadı. Ürün linkten tanındı; bilgi, fotoğraf ve yorumlar eşleşen sitelerden alındı.
        </p>
      )}
      <main className="grid flex-1 grid-cols-1 gap-4 p-3 sm:p-4 min-[1100px]:min-h-0 min-[1100px]:grid-cols-[minmax(420px,41%)_minmax(0,1fr)]">
        <div className="scroll-quiet flex min-w-0 flex-col gap-4 min-[1100px]:min-h-0 min-[1100px]:overflow-auto">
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
        <div className="flex min-w-0 flex-col gap-4 max-[1099px]:order-first min-[1100px]:min-h-0">
          <MarketPanel kit={kit} step={marketStep} phase={stepPhase(marketStep, live)} market={market} selected={selected} onSelect={setSelected} />
          <SignalsStrip kit={kit} step={kit.steps.find((s) => s.id === "signals")} phase={stepPhase(kit.steps.find((s) => s.id === "signals"), live)} />
          <VoicePanel kit={kit} step={step("analysis")} phase={phase("analysis")} selected={selected} onSelect={setSelected} highlight={highlight} />
        </div>
      </main>
      <AgentPuck scene={scene} unread={Math.max(0, thread.length - seen)} hidden={askOpen} onOpen={() => setAskOpen(true)} />
      <KitchenDrawer kit={kit} live={live} now={now} open={kitchenOpen} onOpen={setKitchenOpen} />
      <AskPanel kit={kit} scene={scene} thread={thread} kitNow={now} open={askOpen} onClose={closeAsk} />
    </div>
  );
}
