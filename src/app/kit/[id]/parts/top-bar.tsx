"use client";

import { LinkBar } from "@/app/link-bar";
import { Wordmark } from "@/app/wordmark";
import type { Kit, Step } from "@/lib/kit";
import { ASK_PANEL_ID, ASK_TOGGLE_ID } from "./ask-panel";
import { secs } from "./format";
import { Icon } from "./icons";

const SAY: Record<Step["status"], string> = { done: "tamam", running: "sürüyor", failed: "başarısız", skipped: "atlandı", pending: "sırada" };
const SEG: Record<Step["status"], string> = {
  done: "bg-[#8fd1ad]",
  running: "bg-sheet animate-pulse",
  failed: "bg-[#e0846f]",
  skipped: "bg-[#4a5650]",
  pending: "bg-[#3a4640]",
};

export function TopBar({ kit, live, elapsed, askOpen, onAsk }: { kit: Kit; live: boolean; elapsed: number; askOpen: boolean; onAsk: (open: boolean) => void }) {
  const running = kit.steps.filter((s) => s.status === "running");
  const failed = kit.steps.filter((s) => s.status === "failed").length;
  const status = live
    ? running.length
      ? `${running.map((s) => s.label).join(", ")}`
      : "Sırada bekliyor"
    : kit.status === "failed"
      ? "Tarama tamamlanamadı"
      : failed
        ? `${secs(elapsed)} içinde bitti, ${failed} adım eksik`
        : `${secs(elapsed)} içinde hazır`;
  const pdfReady = kit.status !== "running" && Boolean(kit.product);

  return (
    <header className="relative z-20 bg-ink text-sheet">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 lg:h-14 lg:flex-nowrap lg:py-0">
        <Wordmark />
        <div className="order-3 w-full lg:order-none lg:w-auto lg:max-w-[600px] lg:flex-1">
          <LinkBar variant="bar" initial={kit.inputUrl} />
        </div>

        <div className="order-4 flex min-w-0 flex-1 items-center gap-3 lg:order-none lg:flex-none" title={kit.steps.map((s) => s.label).join(", ")}>
          <ol className="flex gap-[3px]" aria-label="Adımlar">
            {kit.steps.map((s) => (
              <li key={s.id} className={`h-1.5 w-4 rounded-[2px] transition-colors duration-300 ${SEG[s.status]}`}>
                <span className="sr-only">
                  {s.label}: {SAY[s.status]}
                </span>
              </li>
            ))}
          </ol>
          <span className="num flex min-w-0 text-[0.82rem] text-[#c3ccc6]">
            {live && <span className="mr-1.5 text-sheet">{secs(elapsed)}</span>}
            <span className="truncate" aria-live="polite">
              {status}
            </span>
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            id={ASK_TOGGLE_ID}
            type="button"
            aria-expanded={askOpen}
            aria-controls={ASK_PANEL_ID}
            onClick={() => onAsk(!askOpen)}
            className="btn h-9 min-h-0 gap-1.5 bg-marker px-3.5 text-[0.88rem] text-ink hover:bg-[#f8e46a] focus-visible:outline-sheet"
          >
            <Icon name="chat" className="h-4 w-4" />
            Kite sor
          </button>
          <a
            href={pdfReady ? `/api/kits/${kit.id}/pdf` : undefined}
            aria-disabled={!pdfReady}
            onClick={(e) => {
              if (!pdfReady) e.preventDefault();
            }}
            className="btn h-9 min-h-0 gap-1.5 border border-[#45514b] px-3.5 text-[0.88rem] text-sheet hover:border-[#8f9b93]"
          >
            <Icon name="download" className="h-4 w-4" />
            PDF
          </a>
        </div>
      </div>
    </header>
  );
}
