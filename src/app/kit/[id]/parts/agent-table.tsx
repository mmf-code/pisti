"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotionConfig, useSpring, useTime, useTransform, type MotionValue } from "motion/react";
import { sceneOf, type Scene, type SceneSource, type SceneTool, type ToolId } from "@/lib/agent-scene";
import type { Kit, ToolCall } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";
import { AgentFace } from "./agent-face";
import { BrandLogo } from "./brand-logo";
import { secs } from "./format";

const W = 320;
const H = 238;
const CX = W / 2;
const CY = 148;
const R_REST = 114;
const R_NEAR = 78;
const MAX_CARDS = 12;
const SEAT_SPAN = 188;
const SEAT_GAP = 34;
const EASE = [0.23, 1, 0.32, 1] as const;
const RAD = Math.PI / 180;

const TOOL_AT: Record<ToolId, { x: number; y: number }> = { wiro: { x: -46, y: 37 }, scrape: { x: 0, y: 60 }, fal: { x: 46, y: 37 } };

type Picked = { kind: "source"; key: string } | { kind: "tool"; id: ToolId } | null;

export function useAgentScene(kit: Kit, now: number): Scene {
  const tick = Math.floor(now / 500);
  return useMemo(() => sceneOf(kit, tick * 500, siteMeta), [kit, tick]);
}

const ROOM_TOP = 54;
const ROOM_BOTTOM = 58;

export function AgentStage({ scene }: { scene: Scene }) {
  const reduced = useReducedMotionConfig() ?? false;
  const [picked, setPicked] = useState<Picked>(null);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.max(0.6, Math.min(1.7, (el.clientWidth - 24) / W, (el.clientHeight - ROOM_TOP - ROOM_BOTTOM) / H)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const gazeX = useMotionValue(0);
  const gazeY = useMotionValue(0);
  useEffect(() => {
    if (scene.focus) return;
    const a = animate(gazeX, 0, { duration: 0.4, ease: EASE });
    const b = animate(gazeY, 0, { duration: 0.4, ease: EASE });
    return () => {
      a.stop();
      b.stop();
    };
  }, [scene.focus, gazeX, gazeY]);

  const time = useTime();
  const drift = useTransform(time, (t) => (reduced || !scene.live ? 0 : Math.sin(t / 2600) * 5));

  const cards = scene.sources.slice(0, MAX_CARDS);
  const hidden = scene.sources.length - cards.length;
  const pickedSource = picked?.kind === "source" ? scene.sources.find((s) => s.key === picked.key) : undefined;
  const pickedTool = picked?.kind === "tool" ? scene.tools[picked.id] : undefined;

  return (
    <section ref={box} aria-label="Pişti ajanı çalışıyor" className="relative h-full w-full overflow-hidden">
      <StatusLine scene={scene} />

      <div className="absolute inset-x-0" style={{ top: ROOM_TOP, bottom: ROOM_BOTTOM }}>
        <div className="absolute top-1/2 left-1/2" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale})` }}>
          <Felt />
          {cards.map((s, i) => (
            <SourceCard
              key={s.key}
              source={s}
              index={i}
              count={cards.length}
              drift={drift}
              focused={scene.focus === s.key}
              live={scene.live}
              reduced={reduced}
              picked={picked?.kind === "source" && picked.key === s.key}
              gazeX={gazeX}
              gazeY={gazeY}
              onPick={() => setPicked((p) => (p?.kind === "source" && p.key === s.key ? null : { kind: "source", key: s.key }))}
            />
          ))}

          <Hand show={scene.tools.wiro.active} />
          <Print making={scene.making} imageUrl={scene.imageUrl} videoReady={scene.videoReady} />

          <div className="absolute" style={{ left: CX - 38, top: CY - 38 }}>
            <AgentFace mood={scene.mood} gazeX={gazeX} gazeY={gazeY} nod={scene.finished} />
          </div>

          {(Object.keys(TOOL_AT) as ToolId[]).map((id) => (
            <ToolChip
              key={id}
              tool={scene.tools[id]}
              picked={picked?.kind === "tool" && picked.id === id}
              onPick={() => setPicked((p) => (p?.kind === "tool" && p.id === id ? null : { kind: "tool", id }))}
            />
          ))}

          {hidden > 0 && <span className="absolute right-1 bottom-0 font-mono text-[0.68rem] text-ink-3">+{hidden} site daha</span>}
        </div>
      </div>

      <AnimatePresence>
        {(pickedSource || pickedTool) && (
          <motion.div
            key={pickedSource ? pickedSource.key : pickedTool!.id}
            className="card-back absolute inset-x-3 z-[2] overflow-hidden rounded-[12px] border border-kitchen-line text-kitchen-ink"
            style={{ bottom: ROOM_BOTTOM - 6 }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            <CallList
              title={pickedSource ? (pickedSource.via ? `${pickedSource.name}, ${pickedSource.via} sayfasından` : pickedSource.name) : pickedTool!.name}
              calls={pickedSource ? pickedSource.calls : pickedTool!.calls}
              live={scene.live}
              onClose={() => setPicked(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function AgentPuck({ id, scene, unread, hidden, onOpen }: { id?: string; scene: Scene; unread: number; hidden: boolean; onOpen: () => void }) {
  const reduced = useReducedMotionConfig() ?? false;
  const gazeX = useMotionValue(0);
  const gazeY = useMotionValue(0);
  const away = useScrollAway();
  const say = scene.live ? scene.line : "Ajana sor";
  return (
    <AnimatePresence>
      {!hidden && (
        <motion.button
          id={id}
          type="button"
          onClick={onOpen}
          aria-label={`Pişti ajanı: ${scene.line}. Sohbeti aç${unread ? `. ${unread} yeni mesaj` : ""}`}
          tabIndex={away ? -1 : undefined}
          className={`group fixed right-3 bottom-14 z-20 h-16 w-16 rounded-[16px] border border-ink bg-sheet shadow-[0_1px_0_rgb(23_32_27/0.06),0_18px_30px_-16px_rgb(23_32_27/0.5)] sm:right-4 ${away ? "pointer-events-none" : ""}`}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 6 }}
          animate={away ? { opacity: 0, scale: 0.94, y: reduced ? 0 : 24 } : { opacity: 1, scale: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 6 }}
          whileHover={reduced ? undefined : { y: -2 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.2, ease: EASE }}
        >
          <Orbit show={scene.live} spin={!reduced} />
          <span className="absolute inset-0 grid place-items-center">
            <AgentFace mood={scene.mood} gazeX={gazeX} gazeY={gazeY} nod={scene.finished} size={38} />
          </span>
          {unread > 0 && (
            <span className="num absolute -top-2 -right-2 grid h-[22px] min-w-[22px] place-items-center rounded-full border border-ink bg-marker px-1 text-[0.72rem] font-bold text-ink">
              {unread}
            </span>
          )}
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-full mr-2.5 max-w-[min(300px,calc(100vw-6.5rem))] -translate-y-1/2 translate-x-1 truncate rounded-[9px] bg-ink px-3 py-1.5 text-[0.82rem] font-medium whitespace-nowrap text-sheet opacity-0 transition-[opacity,translate] duration-150 ease-[var(--ease-out)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
          >
            {say}
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

function useScrollAway() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const anchor = new WeakMap<Element, number>();
    const onScroll = (e: Event) => {
      const el = e.target === document ? document.scrollingElement : e.target;
      if (!(el instanceof Element) || el.closest("dialog, [role=dialog], aside")) return;
      const top = el.scrollTop;
      const from = anchor.get(el);
      if (from === undefined) {
        anchor.set(el, top);
        return;
      }
      if (Math.abs(top - from) < 8) return;
      anchor.set(el, top);
      const atEnd = top + el.clientHeight >= el.scrollHeight - 8;
      setAway(top > from && !atEnd);
    };
    addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => removeEventListener("scroll", onScroll, { capture: true });
  }, []);
  return away;
}

const ORBIT_R = 25;

function Orbit({ show, spin }: { show: boolean; spin: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          <svg width="64" height="64" viewBox="0 0 64 64" className="absolute -inset-px">
            <circle cx="32" cy="32" r={ORBIT_R} fill="none" stroke="var(--rule-strong)" strokeWidth="1" strokeDasharray="1.5 4" strokeLinecap="round" />
          </svg>
          <motion.span
            className="absolute -inset-px"
            animate={spin ? { rotate: 360 } : { rotate: 0 }}
            transition={spin ? { duration: 3.2, repeat: Infinity, ease: "linear" } : { duration: 0 }}
          >
            {[0, 120, 240].map((a, i) => (
              <span
                key={a}
                className={`absolute h-[9px] w-[7px] rounded-[2px] border border-ink ${i === 0 ? "bg-marker" : "bg-sheet"}`}
                style={{ left: 32 + Math.cos((a - 90) * RAD) * ORBIT_R - 3.5, top: 32 + Math.sin((a - 90) * RAD) * ORBIT_R - 4.5, transform: `rotate(${a}deg)` }}
              />
            ))}
          </motion.span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}

const SEAT_END = (SEAT_SPAN / 2 + 4) * RAD;
const SEATS = `M ${CX - Math.sin(SEAT_END) * R_REST} ${CY - Math.cos(SEAT_END) * R_REST} A ${R_REST} ${R_REST} 0 1 1 ${CX + Math.sin(SEAT_END) * R_REST} ${CY - Math.cos(SEAT_END) * R_REST}`;

function Felt() {
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0" aria-hidden>
      <path d={SEATS} fill="none" stroke="var(--rule-strong)" strokeWidth="1" strokeDasharray="2 5" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r={R_NEAR} fill="var(--paper)" opacity="0.7" />
    </svg>
  );
}

function SourceCard({
  source,
  index,
  count,
  drift,
  focused,
  live,
  reduced,
  picked,
  gazeX,
  gazeY,
  onPick,
}: {
  source: SceneSource;
  index: number;
  count: number;
  drift: MotionValue<number>;
  focused: boolean;
  live: boolean;
  reduced: boolean;
  picked: boolean;
  gazeX: MotionValue<number>;
  gazeY: MotionValue<number>;
  onPick: () => void;
}) {
  const inFlight = source.state === "active" || source.state === "retrying";
  const [echo, setEcho] = useState(false);
  useEffect(() => {
    if (!live || source.ended === 0) return;
    const on = setTimeout(() => setEcho(true), 0);
    const off = setTimeout(() => setEcho(false), 1300);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, [live, source.ended]);
  const busy = inFlight || echo;
  const gap = Math.min(SEAT_GAP, SEAT_SPAN / Math.max(count - 1, 1));
  const slot = -90 + (index - (count - 1) / 2) * gap;
  const angle = useSpring(slot, { stiffness: 90, damping: 18 });
  const seat = busy ? R_NEAR : R_REST;
  const radius = useSpring(reduced ? seat : 0, { stiffness: 140, damping: 17 });
  useEffect(() => (reduced ? angle.jump(slot) : angle.set(slot)), [slot, angle, reduced]);
  useEffect(() => (reduced ? radius.jump(seat) : radius.set(seat)), [seat, radius, reduced]);

  const x = useTransform([drift, angle, radius], ([d, a, r]: number[]) => Math.cos((d + a) * RAD) * r);
  const y = useTransform([drift, angle, radius], ([d, a, r]: number[]) => Math.sin((d + a) * RAD) * r);

  useEffect(() => {
    if (!focused) return;
    const look = () => {
      const len = Math.hypot(x.get(), y.get()) || 1;
      gazeX.set(x.get() / len);
      gazeY.set(y.get() / len);
    };
    look();
    const offX = x.on("change", look);
    const offY = y.on("change", look);
    return () => {
      offX();
      offY();
    };
  }, [focused, x, y, gazeX, gazeY]);

  const tilt = busy ? 0 : index % 2 ? 5 : -5;
  const label = source.via
    ? `${source.name}: ${source.via} sayfasında görüldü, ajan açmadı`
    : `${source.name}: ${STATE_SAY[source.state]}. ${source.calls.length} çağrı`;

  return (
    <>
      {busy && <Rally x={x} y={y} mode={source.state === "retrying" ? "retry" : source.searching ? "search" : "page"} answerOnly={!inFlight} />}
      <motion.button
        type="button"
        onClick={onPick}
        aria-label={label}
        aria-pressed={picked}
        title={source.name}
        style={{ x, y, left: CX - 17, top: CY - 22 }}
        className="absolute h-[44px] w-[34px] [perspective:300px]"
        whileTap={{ scale: 0.94 }}
      >
        <motion.span
          className="relative block h-full w-full [transform-style:preserve-3d]"
          initial={false}
          animate={{
            rotateY: source.state === "failed" ? 180 : 0,
            rotateZ: source.state === "retrying" ? [tilt - 7, tilt + 7, tilt - 3, tilt] : tilt,
            scale: busy ? 1.08 : 1,
          }}
          transition={source.state === "retrying" ? { duration: 0.7, repeat: Infinity, repeatDelay: 0.5, ease: "easeInOut" } : { duration: 0.42, ease: EASE }}
        >
          <span
            className={`absolute inset-0 grid place-items-center rounded-[7px] border bg-white [backface-visibility:hidden] ${
              busy || picked ? "border-ink shadow-[0_6px_14px_-8px_rgb(23_32_27/0.7)]" : source.state === "seen" ? "border-dashed border-rule-strong" : "border-rule-strong"
            }`}
          >
            <BrandLogo key={source.host} host={source.host} local={source.logo} mono={source.mono} size={22} />
            {source.state === "done" && (
              <svg width="9" height="9" viewBox="0 0 10 10" className="absolute -top-1 -left-1" aria-hidden>
                <path d="M5 0.6 9.4 5 5 9.4 0.6 5z" fill="var(--marker)" stroke="var(--ink)" strokeWidth="1" />
              </svg>
            )}
          </span>
          <span className="card-back absolute inset-0 rounded-[7px] border border-complaint [backface-visibility:hidden] [transform:rotateY(180deg)]" />
        </motion.span>
      </motion.button>
    </>
  );
}

const STATE_SAY: Record<SceneSource["state"], string> = { active: "okunuyor", retrying: "yeniden deneniyor", done: "okundu", failed: "okunamadı", seen: "görüldü" };

function Rally({ x, y, mode, answerOnly = false }: { x: MotionValue<number>; y: MotionValue<number>; mode: "page" | "search" | "retry"; answerOnly?: boolean }) {
  const phase = useMotionValue(answerOnly ? 1 : 0);
  useEffect(() => {
    const controls = answerOnly
      ? animate(phase, [1, 2.4], { duration: 1.1, ease: "linear" })
      : animate(phase, [0, 2], { duration: mode === "retry" ? 1.1 : 1.5, repeat: Infinity, ease: "linear" });
    return () => controls.stop();
  }, [phase, mode, answerOnly]);
  const x2 = useTransform(x, (v) => CX + v * 0.8);
  const y2 = useTransform(y, (v) => CY + v * 0.8);
  const x1 = useTransform(x, (v) => CX + v * 0.42);
  const y1 = useTransform(y, (v) => CY + v * 0.42);

  return (
    <>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0" aria-hidden>
        <motion.line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--rule-strong)" strokeWidth="1" strokeDasharray={mode === "retry" ? "1 4" : undefined} />
      </svg>
      {!answerOnly && <Pip x={x} y={y} phase={phase} out />}
      {mode === "page" && <Pip x={x} y={y} phase={phase} shape="page" />}
      {mode === "search" && [0, 0.14, 0.28].map((lag) => <Pip key={lag} x={x} y={y} phase={phase} lag={lag} shape="hit" />)}
    </>
  );
}

function Pip({ x, y, phase, out = false, lag = 0, shape = "ask" }: { x: MotionValue<number>; y: MotionValue<number>; phase: MotionValue<number>; out?: boolean; lag?: number; shape?: "ask" | "page" | "hit" }) {
  const along = (p: number) => {
    const t = out ? p : p - 1 - lag;
    if (t < 0 || t > 1) return null;
    const eased = 1 - (1 - t) * (1 - t);
    return out ? 0.42 + eased * 0.38 : 0.8 - eased * 0.38;
  };
  const px = useTransform([x, phase], ([v, p]: number[]) => v * (along(p) ?? 0));
  const py = useTransform([y, phase], ([v, p]: number[]) => v * (along(p) ?? 0));
  const opacity = useTransform(phase, (p) => (along(p) === null ? 0 : 1));
  const cls =
    shape === "ask"
      ? "h-[5px] w-[5px] rounded-full bg-ink"
      : shape === "page"
        ? "h-[10px] w-[8px] rounded-[2px] border border-ink bg-marker"
        : "h-[6px] w-[6px] rotate-45 border border-ink bg-marker";
  const half = shape === "page" ? 5 : 3;
  return <motion.span aria-hidden className={`pointer-events-none absolute ${cls}`} style={{ x: px, y: py, opacity, left: CX - half, top: CY - half }} />;
}

function Hand({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute"
          style={{ left: CX - 98, top: CY + 56 }}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute h-[15px] w-[11px] rounded-[3px] border border-ink bg-sheet"
              style={{ left: 16, top: 0 }}
              animate={{ x: [-14, 0, 14, 0, -14], y: [1, -3, 1, 3, 1], rotate: [-14, 0, 14, 0, -14], zIndex: [1, 3, 1, 0, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: -i * 0.5 }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Print({ making, imageUrl, videoReady }: { making: Scene["making"]; imageUrl: string | null; videoReady: boolean }) {
  const show = making !== null || Boolean(imageUrl);
  const film = making === "video" || videoReady;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute"
          style={{ left: CX + 64, top: CY + 50, width: 24, height: 30 }}
          initial={{ opacity: 0, scale: 0.5, rotate: 0 }}
          animate={{ opacity: 1, scale: 1, rotate: 9 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ type: "spring", stiffness: 240, damping: 18 }}
        >
          {film && (
            <motion.span
              className="absolute inset-0 rounded-[4px] border border-ink bg-sheet"
              initial={{ x: 0, y: 0, rotate: 0 }}
              animate={making === "video" ? { x: [3, 6, 3], y: [-3, -5, -3], rotate: [4, 9, 4] } : { x: 4, y: -4, rotate: 6 }}
              transition={making === "video" ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3, ease: EASE }}
            />
          )}
          <span className="absolute inset-0 overflow-hidden rounded-[4px] border border-ink bg-sheet">
            {imageUrl ? (
              <motion.img src={imageUrl} alt="" className="h-full w-full object-cover" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} />
            ) : (
              <motion.span
                className="absolute inset-x-0 bottom-0 bg-marker"
                animate={{ height: ["12%", "78%", "12%"] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
            {film && (
              <svg viewBox="0 0 24 30" className="absolute inset-0" aria-hidden>
                <path d="M9.5 10.5v9l7.5-4.5z" fill="var(--ink)" stroke="var(--sheet)" strokeWidth="1" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ToolChip({ tool, picked, onPick }: { tool: SceneTool; picked: boolean; onPick: () => void }) {
  const at = TOOL_AT[tool.id];
  const used = tool.calls.length > 0 || tool.active;
  return (
    <motion.button
      type="button"
      onClick={onPick}
      aria-label={`${tool.name}: ${tool.active ? "çalışıyor" : used ? `${tool.calls.length} çağrı` : "henüz kullanılmadı"}`}
      aria-pressed={picked}
      title={tool.name}
      className={`absolute grid h-[30px] w-[30px] place-items-center rounded-full border bg-white ${
        tool.active || picked ? "border-ink" : tool.failed ? "border-complaint" : "border-rule-strong"
      }`}
      style={{ left: CX + at.x - 15, top: CY + at.y - 15 }}
      initial={false}
      animate={{
        x: tool.active ? -at.x * 0.12 : 0,
        y: tool.active ? -at.y * 0.12 : 0,
        scale: tool.active ? 1.12 : 1,
        opacity: used ? 1 : 0.5,
        boxShadow: tool.active ? "0 0 0 3px var(--marker)" : "0 0 0 0px var(--marker)",
      }}
      transition={{ duration: 0.3, ease: EASE }}
      whileTap={{ scale: 0.94 }}
    >
      <BrandLogo host={tool.host} local={null} mono={tool.name.slice(0, 2)} size={17} />
    </motion.button>
  );
}

function StatusLine({ scene }: { scene: Scene }) {
  return (
    <div className="absolute top-3 left-3 z-[1] flex h-9 w-[min(400px,calc(100%-1.5rem))] items-center gap-2.5 overflow-hidden rounded-[10px] bg-ink px-3.5 text-sheet">
      <span aria-hidden className={`h-[7px] w-[7px] flex-none rotate-45 ${scene.live ? "bg-marker" : "bg-kitchen-dim"}`} />
      <div role="status" aria-live="polite" className="relative h-full min-w-0 flex-1">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.p
            key={scene.line}
            className="absolute inset-0 flex items-center truncate text-[0.84rem] font-medium"
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <span className="truncate">{scene.line}</span>
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function CallList({ title, calls, live, onClose }: { title: string; calls: ToolCall[]; live: boolean; onClose: () => void }) {
  const rows = [...calls].reverse();
  return (
    <div className="px-3.5 pt-2.5 pb-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[0.82rem] font-semibold">{title}</h3>
        <button type="button" onClick={onClose} className="rounded-[6px] px-1.5 py-0.5 text-[0.75rem] text-kitchen-dim transition-colors duration-150 hover:text-kitchen-ink">
          Kapat
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="mt-1.5 text-[0.78rem] text-kitchen-dim">Bu kit için henüz çağrı yok.</p>
      ) : (
        <ul className="scroll-quiet mt-1.5 max-h-[148px] space-y-1.5 overflow-auto">
          {rows.map((c, i) => {
            const open = c.state === "running";
            const running = open && live;
            return (
              <li key={`${c.at}-${i}`} className="grid grid-cols-[8px_minmax(0,1fr)_auto] items-baseline gap-x-2 text-[0.76rem]">
                <span aria-hidden className={`mt-1 h-[6px] w-[6px] self-start rounded-full ${running ? "bg-marker" : c.ok && !open ? "bg-[#8fd1ad]" : "bg-[#e0846f]"}`} />
                <span className="min-w-0">
                  <span className="block truncate">
                    <span className="text-kitchen-dim">{c.tool} · </span>
                    {c.what}
                  </span>
                  <span className="block truncate font-mono text-[0.68rem] text-kitchen-dim">{c.target}</span>
                  {c.meta ? <span className={`block font-mono text-[0.68rem] ${c.ok ? "text-kitchen-dim" : "text-[#e0846f]"}`}>{c.meta}</span> : null}
                </span>
                <span className="num text-right font-mono text-[0.68rem] text-kitchen-dim">{running ? "sürüyor" : open ? "yanıtsız" : c.ms != null ? secs(c.ms) : ""}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
