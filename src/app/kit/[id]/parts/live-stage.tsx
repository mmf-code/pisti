"use client";

import type { Scene } from "@/lib/agent-scene";
import type { Answer } from "@/lib/answers";
import type { Kit } from "@/lib/kit";
import { AgentStage } from "./agent-table";
import { AnswersStrip } from "./answers-strip";

export function LiveStage({
  kit,
  scene,
  answers,
  onOpen,
}: {
  kit: Kit;
  scene: Scene;
  answers: Answer[];
  onOpen: () => void;
}) {
  const done = kit.steps.filter((s) => s.status === "done").length;
  const total = kit.steps.filter((s) => s.status !== "skipped").length;
  return (
    <main className="grid flex-1 place-items-center p-3 sm:p-6 min-[1100px]:min-h-0">
      <div className="grid w-full max-w-[1080px] items-center gap-6 min-[900px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] min-[900px]:gap-10">
        <figure aria-label="Ajan çalışıyor" className="relative h-[min(58dvh,480px)] min-h-[340px] overflow-hidden rounded-[14px] border border-rule bg-sheet">
          <AgentStage scene={scene} />
        </figure>

        <section aria-label="Üç soru, üç cevap" aria-live="polite">
          <p className="font-display text-[1.15rem] leading-snug font-semibold">{kit.product?.name ?? "Linkiniz okunuyor"}</p>
          <div className="mt-2.5">
            <AnswersStrip answers={answers} layout="stack" />
          </div>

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
