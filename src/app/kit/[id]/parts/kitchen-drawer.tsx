"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Kit, SourceTrail, Step, ToolCall } from "@/lib/kit";
import { usageTotals } from "@/lib/usage";
import { fmtInt, host, secs } from "./format";

const KEY = "pisti:mutfak-open";
const TOOL_COLOR: Record<ToolCall["tool"], string> = { "Scrape.do": "#7fc4a0", Wiro: "#e3a76f", fal: "#86ade0" };
const ROLE: Record<SourceTrail["role"], string> = { input: "Sizin sayfanız", search: "Arama", product: "Ürün sayfası", aggregator: "Fiyat karşılaştırma", qa: "Soru ve cevap", reviews: "Yorumlar" };
const TABS = [
  { key: "steps", label: "Adımlar" },
  { key: "calls", label: "Çağrılar" },
  { key: "sources", label: "Kaynaklar" },
] as const;
type Tab = (typeof TABS)[number]["key"];

let memory: boolean | null = null;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const readOpen = () => {
  if (memory !== null) return memory;
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export function useKitchenOpen(): [boolean, (v: boolean) => void] {
  const open = useSyncExternalStore(subscribe, readOpen, () => false);
  const set = useCallback((v: boolean) => {
    memory = v;
    try {
      localStorage.setItem(KEY, v ? "1" : "0");
    } catch {
    }
    listeners.forEach((l) => l());
  }, []);
  return [open, set];
}

export function KitchenDrawer({ kit, live, now, open, onOpen }: { kit: Kit; live: boolean; now: number; open: boolean; onOpen: (v: boolean) => void }) {
  const [tab, setTab] = useState<Tab>("steps");
  const reduce = useReducedMotion();
  const calls = kit.calls ?? [];
  const t = usageTotals(calls);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpen(false);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onOpen]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mutfak"
        onClick={() => onOpen(!open)}
        className="card-back sticky bottom-0 z-40 flex h-11 w-full flex-none items-center gap-3 border-t border-kitchen-line px-4 text-left text-kitchen-ink sm:px-5"
      >
        <span className="font-display text-[0.95rem] font-bold">Mutfak</span>
        <svg width="12" height="12" viewBox="0 0 12 12" className={`transition-transform duration-200 ${open ? "" : "rotate-180"}`} aria-hidden>
          <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <span className="num min-w-0 truncate font-mono text-[0.74rem] text-kitchen-dim">
          {kit.steps.length} adım, {calls.length} çağrı
          <span className="max-sm:hidden">
            {calls.length > 0 &&
              `. Scrape.do ${t.scrapes} istek, ${fmtInt(t.credits)} kredi. Wiro ${t.wiroCalls} çağrı, ${fmtInt(t.tokens)} token. fal ${t.falJobs} iş`}
          </span>
        </span>
        <span className="ml-auto text-[0.75rem] whitespace-nowrap text-kitchen-dim max-md:hidden">{open ? "Kapat" : "Nasıl hazırlandığını görün"}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.section
            id="mutfak"
            aria-label="Mutfak"
            className="card-back fixed inset-x-0 bottom-11 z-30 flex h-[min(52dvh,440px)] flex-col border-t border-kitchen-line text-kitchen-ink shadow-[0_-18px_40px_-20px_rgb(0_0_0/0.5)]"
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0.12 } } : { y: "100%", transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] } }}
            transition={{ duration: reduce ? 0.15 : 0.28, ease: [0.32, 0.72, 0, 1] }}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-kitchen-line px-4 py-2 sm:px-5">
              <div role="tablist" aria-label="Mutfak bölümleri" className="flex rounded-[9px] bg-kitchen-2 p-[3px]">
                {TABS.map((x, i) => (
                  <button
                    key={x.key}
                    id={`mutfak-tab-${x.key}`}
                    type="button"
                    role="tab"
                    aria-selected={tab === x.key}
                    aria-controls={`mutfak-panel-${x.key}`}
                    tabIndex={tab === x.key ? 0 : -1}
                    onClick={() => setTab(x.key)}
                    onKeyDown={(e) => {
                      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                      const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length].key;
                      setTab(next);
                      document.getElementById(`mutfak-tab-${next}`)?.focus();
                    }}
                    className={`h-[28px] rounded-[7px] px-3 text-[0.8rem] font-semibold transition-colors duration-150 ${
                      tab === x.key ? "bg-kitchen-ink text-kitchen" : "text-kitchen-dim hover:text-kitchen-ink"
                    }`}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
              {tab !== "sources" && (
                <ul className="flex gap-3 font-mono text-[0.72rem] text-kitchen-dim" aria-label="Araç renkleri">
                  {(Object.keys(TOOL_COLOR) as ToolCall["tool"][]).map((k) => (
                    <li key={k} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[2px]" style={{ background: TOOL_COLOR[k] }} aria-hidden />
                      {k}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div id={`mutfak-panel-${tab}`} role="tabpanel" aria-labelledby={`mutfak-tab-${tab}`} className="scroll-quiet scroll-x-hint min-h-0 flex-1 overflow-auto">
              {tab === "steps" && <Waterfall kit={kit} live={live} now={now} />}
              {tab === "calls" && <Calls kit={kit} live={live} />}
              {tab === "sources" && <Sources kit={kit} live={live} />}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

function Waterfall({ kit, live, now }: { kit: Kit; live: boolean; now: number }) {
  const calls = kit.calls ?? [];
  const t0 = kit.createdAt;
  const ends = [...kit.steps.map((s) => s.endedAt ?? (s.status === "running" ? now : 0)), ...calls.map((c) => c.at), live ? now : 0];
  const span = Math.max(1, Math.max(...ends) - t0);
  const pct = (t: number) => `${Math.min(100, Math.max(0, ((t - t0) / span) * 100))}%`;
  const width = (a: number, b: number) => `${Math.max(0.4, ((b - a) / span) * 100)}%`;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="min-w-[640px] px-4 py-3 sm:px-5">
      <div className="grid grid-cols-[180px_minmax(0,1fr)] gap-x-4">
        <span />
        <div className="relative mb-1 h-4 font-mono text-[0.68rem] text-kitchen-dim">
          {ticks.map((f) => (
            <span key={f} className="num absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full" style={{ left: `${f * 100}%` }}>
              {secs(span * f)}
            </span>
          ))}
        </div>
        {kit.steps.map((s) => (
          <WaterfallRow key={s.id} s={s} calls={calls.filter((c) => c.step === s.id)} now={now} live={live} pct={pct} width={width} />
        ))}
      </div>
      {calls.length === 0 && <p className="mt-2 font-mono text-[0.75rem] text-kitchen-dim">Bu kit için çağrı kaydı yok. Adım süreleri gösteriliyor.</p>}
    </div>
  );
}

function WaterfallRow({
  s,
  calls,
  now,
  live,
  pct,
  width,
}: {
  s: Step;
  calls: ToolCall[];
  now: number;
  live: boolean;
  pct: (t: number) => string;
  width: (a: number, b: number) => string;
}) {
  const lanes: number[] = [];
  const placed = calls
    .map((c) => (c.state === "running" ? { c, a: c.at, b: live ? Math.max(now, c.at) : c.at } : { c, a: c.at - (c.ms ?? 0), b: c.at }))
    .sort((x, y) => x.a - y.a)
    .map((x) => {
      let lane = lanes.findIndex((end) => end <= x.a);
      if (lane === -1 || lane > 3) lane = Math.min(lanes.length, 3);
      lanes[lane] = x.b;
      return { ...x, lane };
    });
  const end = s.endedAt ?? (s.status === "running" ? now : undefined);
  const laneCount = Math.min(4, Math.max(lanes.length, 1));
  return (
    <>
      <div className="flex min-w-0 items-start gap-2 border-t border-kitchen-line py-2 text-[0.8rem]">
        <span className={`mt-[5px] h-2 w-2 shrink-0 rounded-full ${s.status === "done" ? "bg-[#8fd1ad]" : s.status === "failed" ? "bg-[#e0846f]" : s.status === "running" ? "animate-pulse bg-kitchen-ink" : "bg-kitchen-line"}`} aria-hidden />
        <span className="min-w-0">
          <span className="block truncate">{s.label}</span>
          <span className="block font-mono text-[0.68rem] text-kitchen-dim">
            {s.sponsor}
            {s.startedAt && end ? `, ${secs(end - s.startedAt)}` : s.status === "pending" ? ", bekliyor" : s.status === "skipped" ? ", atlandı" : ""}
          </span>
        </span>
      </div>
      <div className="relative border-t border-kitchen-line" style={{ height: 22 + laneCount * 6 }} title={s.note}>
        {s.startedAt && end && (
          <span
            className={`absolute top-2.5 h-2 rounded-[2px] ${s.status === "failed" ? "bg-[#e0846f]" : "bg-kitchen-ink/80"} ${s.status === "running" ? "animate-pulse" : ""}`}
            style={{ left: pct(s.startedAt), width: width(s.startedAt, end) }}
          />
        )}
        {placed.map(({ c, a, b, lane }, i) => (
          <span
            key={i}
            className={`absolute h-[4px] rounded-[1px] ${c.ok ? "" : "opacity-50 outline outline-1 outline-[#e0846f]"}`}
            style={{ left: pct(a), width: width(a, b), top: 22 + lane * 6, background: TOOL_COLOR[c.tool] }}
            title={`${c.tool}: ${c.what}${c.ms != null ? `, ${secs(c.ms)}` : c.state === "running" ? (live ? ", sürüyor" : ", yarıda kaldı") : ""}${c.meta ? `, ${c.meta}` : ""}`}
          />
        ))}
      </div>
    </>
  );
}

const startedAt = (c: ToolCall) => c.at - (c.ms ?? 0);

function Calls({ kit, live }: { kit: Kit; live: boolean }) {
  const calls = [...(kit.calls ?? [])].sort((a, b) => startedAt(a) - startedAt(b));
  const box = useRef<HTMLDivElement>(null);
  const stepLabel = (id?: Step["id"]) => kit.steps.find((x) => x.id === id)?.label ?? "";

  useEffect(() => {
    const el = box.current?.closest("[role=tabpanel]");
    if (!el || !live) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) el.scrollTop = el.scrollHeight;
  }, [calls.length, live]);

  if (!calls.length) return <p className="px-5 py-4 font-mono text-[0.78rem] text-kitchen-dim">{live ? "İlk çağrı bekleniyor." : "Bu kit için çağrı kaydı yok."}</p>;
  return (
    <div ref={box}>
      <table className="w-full min-w-[760px] border-collapse text-left font-mono text-[0.74rem]">
        <caption className="sr-only">Kit hazırlanırken yapılan araç çağrıları, sırasıyla</caption>
        <thead className="sticky top-0 bg-kitchen">
          <tr className="border-b border-kitchen-line text-kitchen-dim">
            <th scope="col" className="py-1.5 pr-3 pl-5 font-medium">An</th>
            <th scope="col" className="py-1.5 pr-3 font-medium">Araç</th>
            <th scope="col" className="py-1.5 pr-3 font-medium">İş</th>
            <th scope="col" className="py-1.5 pr-3 font-medium">Adım</th>
            <th scope="col" className="py-1.5 pr-3 text-right font-medium">Süre</th>
            <th scope="col" className="py-1.5 pr-5 font-medium">Ayrıntı</th>
          </tr>
        </thead>
        <tbody>
          {calls.map((c, i) => (
            <tr key={i} className={`border-b border-kitchen-line/60 align-top last:border-b-0 ${c.ok ? "" : "text-[#f0a493]"}`}>
              <td className="num py-1.5 pr-3 pl-5 whitespace-nowrap text-kitchen-dim">+{secs(startedAt(c) - kit.createdAt)}</td>
              <td className="py-1.5 pr-3 whitespace-nowrap">
                <span className="mr-1.5 inline-block h-2 w-2 rounded-[2px]" style={{ background: TOOL_COLOR[c.tool] }} aria-hidden />
                {c.tool}
              </td>
              <td className="max-w-[340px] py-1.5 pr-3">
                <span className="block font-sans text-[0.8rem]">{c.what}</span>
                <span className={`block truncate ${c.ok ? "text-kitchen-dim" : ""}`} title={c.target}>
                  {c.target}
                </span>
              </td>
              <td className="py-1.5 pr-3 font-sans text-[0.78rem] text-kitchen-dim">{stepLabel(c.step)}</td>
              <td className="num py-1.5 pr-3 text-right whitespace-nowrap">{c.ms != null ? secs(c.ms) : c.state === "running" ? (live ? "sürüyor" : "yarıda kaldı") : ""}</td>
              <td className={`num py-1.5 pr-5 ${c.ok ? "text-kitchen-dim" : ""}`}>{c.meta}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Sources({ kit, live }: { kit: Kit; live: boolean }) {
  if (!kit.sources.length) return <p className="px-5 py-4 font-mono text-[0.78rem] text-kitchen-dim">{live ? "Henüz kaynak okunmadı." : "Kaynak okunmadı."}</p>;
  return (
    <ol className="px-4 py-2 sm:px-5">
      {kit.sources.map((s, i) => (
        <li key={i} className="grid grid-cols-[1.5rem_140px_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-kitchen-line/60 py-1.5 text-[0.8rem] last:border-b-0 max-sm:grid-cols-[1.5rem_minmax(0,1fr)_auto]">
          <span className="num font-mono text-[0.7rem] text-kitchen-dim">{i + 1}</span>
          <span className="text-kitchen-dim max-sm:hidden">{ROLE[s.role]}</span>
          <span className="min-w-0">
            <span className="font-semibold">{s.site}</span>{" "}
            <a href={s.url} target="_blank" rel="noreferrer" className="font-mono text-[0.72rem] text-kitchen-dim underline decoration-kitchen-line underline-offset-2 hover:text-kitchen-ink" title={s.url}>
              {host(s.url)}
            </a>
            {s.note && <span className="ml-2 font-mono text-[0.72rem] text-kitchen-dim">{s.note}</span>}
          </span>
          <span className={`num font-mono text-[0.72rem] whitespace-nowrap ${s.ok ? "text-[#8fd1ad]" : "text-[#f0a493]"}`}>
            {s.ok ? "okundu" : "okunamadı"}
            {s.ms ? `, ${secs(s.ms)}` : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}
