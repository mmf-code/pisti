"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { Scene, ThreadEntry, ThreadSite } from "@/lib/agent-scene";
import type { Kit } from "@/lib/kit";
import { AgentFace } from "./agent-face";
import { CallList } from "./agent-table";
import { BrandLogo } from "./brand-logo";
import { secs, totalMs } from "./format";

const EASE = [0.23, 1, 0.32, 1] as const;
const MAX_SITES = 10;

type Open = { step: string; site: string | null } | null;

function shortLink(u: string) {
  return u.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
}

export function AgentThread({ kit, scene, thread, now }: { kit: Kit; scene: Scene; thread: ThreadEntry[]; now: number }) {
  const [open, setOpen] = useState<Open>(null);
  const toggle = (step: string, site: string | null) => setOpen((o) => (o && o.step === step && o.site === site ? null : { step, site }));

  return (
    <ol className="space-y-3.5" aria-label="Ajanın yaptıkları">
      <li className="flex justify-end">
        <a
          href={kit.inputUrl}
          target="_blank"
          rel="noreferrer"
          title={kit.inputUrl}
          className="max-w-[88%] truncate rounded-[14px] rounded-br-[4px] bg-ink px-3.5 py-2 font-mono text-[0.78rem] text-sheet underline-offset-2 hover:underline"
        >
          {shortLink(kit.inputUrl)}
        </a>
      </li>
      {thread.map((m) => (
        <Message key={m.step} m={m} open={open?.step === m.step ? open.site : undefined} live={scene.live} onToggle={(site) => toggle(m.step, site)} />
      ))}
      {scene.live ? <Working scene={scene} /> : <Summary kit={kit} scene={scene} now={now} />}
    </ol>
  );
}

function Message({ m, open, live, onToggle }: { m: ThreadEntry; open: string | null | undefined; live: boolean; onToggle: (site: string | null) => void }) {
  const reduce = useReducedMotion();
  const mark = m.status === "done" ? "bg-marker" : m.status === "failed" ? "bg-complaint" : "bg-rule-strong";
  const shown = m.sites.slice(0, MAX_SITES);
  const tools = (["Scrape.do", "Wiro", "fal"] as const).filter((t) => m.count[t] > 0).map((t) => `${t} ${m.count[t]}`);
  const site = open ? [...m.sites, ...m.seen].find((s) => s.key === open) : undefined;
  const expanded = open !== undefined;

  return (
    <li className="arrive grid grid-cols-[14px_minmax(0,1fr)] gap-x-2">
      <span aria-hidden className={`mt-[7px] h-[7px] w-[7px] rotate-45 border border-ink ${mark}`} />
      <div className="min-w-0">
        <p className={`text-[0.9rem] leading-[1.45] font-medium ${m.status === "skipped" ? "text-ink-2" : ""}`}>{m.text}</p>
        {m.note && (
          <p className={`mt-0.5 leading-[1.4] break-words ${m.status === "failed" ? "font-mono text-[0.72rem] text-complaint" : "text-[0.79rem] text-ink-2"}`}>{m.note}</p>
        )}

        {(shown.length > 0 || tools.length > 0) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {shown.map((s) => (
              <SiteChip key={s.key} site={s} picked={open === s.key} onPick={() => onToggle(s.key)} />
            ))}
            {m.sites.length > shown.length && <span className="font-mono text-[0.7rem] text-ink-3">+{m.sites.length - shown.length}</span>}
            {tools.length > 0 && (
              <button
                type="button"
                onClick={() => onToggle(null)}
                aria-expanded={open === null}
                className={`num rounded-[6px] px-1.5 py-1 font-mono text-[0.7rem] transition-colors duration-150 hover:bg-paper hover:text-ink ${open === null ? "bg-paper text-ink" : "text-ink-3"}`}
              >
                {tools.join(" · ")}
                {m.ms != null && ` · ${secs(m.ms)}`}
              </button>
            )}
          </div>
        )}

        {m.seen.length > 0 && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-[0.74rem] text-ink-2">{m.seen[0].via} sayfasında gördüklerim:</span>
            {m.seen.slice(0, MAX_SITES).map((s) => (
              <SiteChip key={s.key} site={s} picked={open === s.key} onPick={() => onToggle(s.key)} />
            ))}
            {m.seen.length > MAX_SITES && <span className="font-mono text-[0.7rem] text-ink-3">+{m.seen.length - MAX_SITES}</span>}
          </div>
        )}

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key={open ?? "all"}
              className="card-back mt-2 overflow-hidden rounded-[12px] border border-kitchen-line text-kitchen-ink"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              <CallList
                title={site ? (site.via ? `${site.name}, ${site.via} sayfasından` : site.name) : "Bu adımın çağrıları"}
                calls={site ? site.calls : m.calls}
                live={live}
                onClose={() => onToggle(open ?? null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </li>
  );
}

function SiteChip({ site: s, picked, onPick }: { site: ThreadSite; picked: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={picked}
      aria-label={s.via ? `${s.name}: ${s.via} sayfasında görüldü, ajan açmadı` : `${s.name}: ${s.ok ? "okundu" : "okunamadı"}. ${s.calls.length} çağrı`}
      title={s.via ? `${s.name} (${s.via} sayfasında görüldü)` : s.name}
      className={`relative grid h-[30px] w-[24px] place-items-center rounded-[5px] border bg-white transition-[translate,scale,border-color] duration-150 ease-[var(--ease-out)] hover:-translate-y-0.5 active:scale-[0.96] ${
        picked ? "border-ink shadow-[0_5px_10px_-7px_rgb(23_32_27/0.7)]" : s.via ? "border-dashed border-rule-strong" : s.ok ? "border-rule-strong" : "border-complaint"
      }`}
    >
      <span className={s.ok ? "" : "opacity-45 grayscale"}>
        <BrandLogo key={s.host} host={s.host || null} local={s.logo} mono={s.mono} size={16} />
      </span>
    </button>
  );
}

function Working({ scene }: { scene: Scene }) {
  const reduce = useReducedMotion();
  const gazeX = useMotionValue(0);
  const gazeY = useMotionValue(0);
  return (
    <li className="flex items-center gap-2">
      <span className="-ml-1 flex-none">
        <AgentFace mood={scene.mood} gazeX={gazeX} gazeY={gazeY} nod={scene.finished} size={30} />
      </span>
      <span className="min-w-0 text-[0.86rem] text-ink-2">{scene.line}</span>
      <span aria-hidden className="flex flex-none gap-[3px]">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-[4px] w-[4px] rounded-full bg-ink-3"
            animate={reduce ? { opacity: 0.6 } : { opacity: [0.25, 1, 0.25] }}
            transition={reduce ? { duration: 0 } : { duration: 1.2, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
          />
        ))}
      </span>
    </li>
  );
}

function Summary({ kit, scene, now }: { kit: Kit; scene: Scene; now: number }) {
  const gazeX = useMotionValue(0);
  const gazeY = useMotionValue(0);
  const calls = (kit.calls ?? []).filter((c) => c.state !== "running").length;
  const failed = kit.status === "failed";
  const opened = scene.sources.filter((s) => s.state !== "seen").length;
  const seen = scene.sources.filter((s) => s.state === "seen");
  return (
    <li className="arrive flex items-center gap-2">
      <span className="-ml-1 flex-none">
        <AgentFace mood={scene.mood} gazeX={gazeX} gazeY={gazeY} nod={0} size={30} />
      </span>
      <p className="min-w-0 text-[0.9rem] leading-[1.45]">
        {failed ? (
          <>
            <b className="font-semibold">Tarama yarıda kaldı.</b> <span className="text-ink-2">Okuyabildiğim kısım ekranda.</span>
          </>
        ) : (
          <>
            <b className="font-semibold">Kit hazır.</b>{" "}
            <span className="text-ink-2">
              {secs(totalMs(kit, now))} sürdü. {opened} siteyi açtım, {calls} çağrı yaptım.
              {seen.length > 0 && ` ${seen.length} pazar yerini de ${seen[0].via} sayfasında gördüm.`}
            </span>
          </>
        )}
      </p>
    </li>
  );
}
