"use client";

import type { Scene } from "@/lib/agent-scene";
import type { Kit, Step } from "@/lib/kit";
import type { MarketView, Phase } from "@/lib/view";
import { AgentStage } from "./agent-table";
import { fmtInt } from "./format";
import { Verdict } from "./market-panel";

export function LiveStage({
  kit,
  scene,
  market,
  marketStep,
  marketPhase,
  onOpen,
}: {
  kit: Kit;
  scene: Scene;
  market: MarketView | null;
  marketStep: Step;
  marketPhase: Phase;
  onOpen: () => void;
}) {
  const v = kit.voice;
  const top = kit.signals ? [...kit.signals.reasons].sort((a, b) => b.count - a.count)[0] : undefined;
  const done = kit.steps.filter((s) => s.status === "done").length;
  const total = kit.steps.filter((s) => s.status !== "skipped").length;
  return (
    <main className="grid flex-1 place-items-center p-3 sm:p-6 min-[1100px]:min-h-0">
      <div className="grid w-full max-w-[1080px] items-center gap-6 min-[900px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] min-[900px]:gap-10">
        <figure aria-label="Ajan çalışıyor" className="relative h-[min(58dvh,480px)] min-h-[340px] overflow-hidden rounded-[14px] border border-rule bg-sheet">
          <AgentStage scene={scene} />
        </figure>

        <section aria-label="Genel sonuç" aria-live="polite">
          <p className="text-[0.82rem] text-ink-2">{kit.product?.name ?? "Linkiniz okunuyor"}</p>
          <div className="mt-2">
            <Verdict market={market} step={marketStep} phase={marketPhase} />
          </div>

          <ul className="mt-5 space-y-2.5 border-t border-rule pt-4 text-[0.92rem]">
            <Line ready={Boolean(v)} waiting="Müşteri yorumları okunuyor.">
              {v && (
                <>
                  <b className="num">{fmtInt(v.reviewCount)} yorum</b> okundu.
                  {v.praised[0] && <> En çok övülen: {v.praised[0].title}.</>}
                  {v.complaints[0] && <> En çok şikâyet: {v.complaints[0].title}.</>}
                </>
              )}
            </Line>
            <Line ready={Boolean(top)} waiting="İade ve şikâyet nedenleri sayılıyor.">
              {top && (top.count > 0 ? <>En sık neden: {top.phrase}.</> : <>Yorumlarda iade ya da şikâyet nedeni öne çıkmadı.</>)}
            </Line>
            <Line ready={Boolean(kit.copy)} waiting="Sayfa metni yazılıyor.">
              Sayfa metni hazır{kit.fixes?.items.length ? `, sayfanız için ${kit.fixes.items.length} değişiklik çıktı` : ""}.
            </Line>
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" onClick={onOpen} className="btn btn-line h-10 min-h-0 px-4 text-[0.9rem]">
              Ayrıntıları şimdi aç
            </button>
            <span className="num text-[0.8rem] text-ink-2">
              {done}/{total} adım tamam. Bitince ayrıntılar kendiliğinden açılır.
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}

function Line({ ready, waiting, children }: { ready: boolean; waiting: string; children: React.ReactNode }) {
  return (
    <li className="flex items-baseline gap-2.5">
      <span aria-hidden className={`relative top-[-1px] h-2 w-2 flex-none rounded-full ${ready ? "bg-praise" : "animate-pulse bg-rule-strong motion-reduce:animate-none"}`} />
      {ready ? <span className="arrive">{children}</span> : <span className="text-ink-3">{waiting}</span>}
    </li>
  );
}
