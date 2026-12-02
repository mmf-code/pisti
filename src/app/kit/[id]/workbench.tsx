"use client";

import { useEffect, useMemo, useState } from "react";
import type { Kit, StepId } from "@/lib/kit";
import { marketView } from "@/lib/view";
import { CopyPanel } from "./parts/copy-panel";
import { isLive, totalMs, type InsightRef } from "./parts/format";
import { KitchenDrawer, useKitchenOpen } from "./parts/kitchen-drawer";
import { MarketPanel } from "./parts/market-panel";
import { MediaPanel } from "./parts/media-panel";
import { TopBar } from "./parts/top-bar";
import { VoicePanel } from "./parts/voice-panel";

const POLL_MS = 1500;

export function Workbench({ initial }: { initial: Kit }) {
  const [kit, setKit] = useState(initial);
  const [now, setNow] = useState(initial.updatedAt);
  const [selected, setSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<InsightRef | null>(null);
  const [kitchenOpen, setKitchenOpen] = useKitchenOpen();
  const live = isLive(kit);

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

  return (
    <div className="flex min-h-dvh flex-col bg-paper min-[1100px]:h-dvh min-[1100px]:overflow-hidden">
      <TopBar kit={kit} live={live} elapsed={totalMs(kit, now)} />
      <main className="grid flex-1 grid-cols-1 gap-4 p-3 sm:p-4 min-[1100px]:min-h-0 min-[1100px]:grid-cols-[minmax(420px,41%)_minmax(0,1fr)]">
        <div className="scroll-quiet flex min-w-0 flex-col gap-4 min-[1100px]:min-h-0 min-[1100px]:overflow-auto">
          <MediaPanel kit={kit} imageStep={step("image")} videoStep={step("video")} />
          <CopyPanel kit={kit} step={step("copy")} market={market} onHover={setHighlight} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 max-[1099px]:order-first min-[1100px]:min-h-0">
          <MarketPanel kit={kit} step={marketStep} market={market} selected={selected} onSelect={setSelected} />
          <VoicePanel kit={kit} step={step("analysis")} selected={selected} onSelect={setSelected} highlight={highlight} />
        </div>
      </main>
      <KitchenDrawer kit={kit} live={live} now={now} open={kitchenOpen} onOpen={setKitchenOpen} />
    </div>
  );
}
