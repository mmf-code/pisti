"use client";

import { useEffect, useRef } from "react";

export function PanelWindow({ open, onClose, title, note, children }: { open: boolean; onClose: () => void; title: string; note?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-2 backdrop:bg-ink/60 sm:p-5"
    >
      {open && (
        <div className="arrive flex h-full flex-col overflow-hidden rounded-[16px] border border-ink bg-paper shadow-[0_30px_60px_-30px_rgb(23_32_27/0.7)]">
          <header className="flex flex-none flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule bg-sheet px-4 py-3 sm:px-6">
            <h2 className="text-[1.15rem] font-bold">{title}</h2>
            {note && <span className="num text-[0.82rem] text-ink-2">{note}</span>}
            <button type="button" onClick={onClose} className="btn ml-auto h-9 min-h-0 border border-rule-strong bg-sheet px-3.5 text-[0.85rem] hover:border-ink-2">
              Kapat
            </button>
          </header>
          <div className="scroll-quiet min-h-0 flex-1 overflow-auto p-3 sm:p-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
