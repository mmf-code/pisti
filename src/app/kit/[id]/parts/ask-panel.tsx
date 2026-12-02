"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Scene, ThreadEntry } from "@/lib/agent-scene";
import type { Kit } from "@/lib/kit";
import type { AskResult, SourceRef } from "@/lib/sales-agent";
import { AgentThread } from "./agent-thread";
import { host, secs } from "./format";

export const ASK_PANEL_ID = "kite-sor";
export const ASK_TOGGLE_ID = "kite-sor-toggle";

const EXAMPLES = [
  "Ürünüm piyasada nerede duruyor, fiyatı ve stoku başka sitelerde nasıl?",
  "Müşteri bu üründe neyi önemsiyor, neden vazgeçiyor?",
  "Bu içgörüyle ürün sayfam nasıl daha çok satar?",
];

export type AskHandle = { send: (question: string) => void };
const MIN = 3;
const MAX = 300;
const SERVER_DOWN = "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip yeniden sorun.";
const EASE = [0.32, 0.72, 0, 1] as const;

const TOOL_SAY: Record<string, string> = {
  search_texts: "Yorum ve sorularda aradı",
  get_market: "Pazar verisini aldı",
  get_signals: "İade ve şikâyet sayımını aldı",
  get_fixes: "Sayfa önerilerini aldı",
  get_channels: "Kanalları karşılaştırdı",
  get_steps: "Kitin adım notlarına baktı",
  read_live: "Sayfayı şimdi canlı okudu",
  price_check: "Fiyat senaryosunu hesapladı",
};

function toolInput(input: Record<string, unknown>): string {
  if (typeof input.query === "string") return `"${input.query}"`;
  if (typeof input.url === "string") return input.url;
  const pct = typeof input.change_pct === "number" ? input.change_pct : 0;
  const price = typeof input.new_price === "number" ? input.new_price : 0;
  if (price > 0) return `${price.toLocaleString("tr-TR")} TL`;
  if (pct !== 0) return `%${Math.abs(pct)} ${pct < 0 ? "indirim" : "zam"}`;
  return typeof input.purpose === "string" ? input.purpose : "";
}

type Exchange = {
  id: number;
  question: string;
  state: "asking" | "done" | "failed";
  startedAt: number;
  result?: AskResult;
  error?: string;
};

const clock = () => Date.now();

class AskError extends Error {}

const arrow = (
  <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden>
    <path d="M4 2h6v6M10 2 3 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export function AskPanel({
  kit,
  scene,
  thread,
  kitNow,
  open,
  onClose,
  seed,
  ref,
}: {
  ref?: Ref<AskHandle>;
  kit: Kit;
  scene: Scene;
  thread: ThreadEntry[];
  kitNow: number;
  open: boolean;
  onClose: () => void;
  seed?: { n: number; text: string } | null;
}) {
  const [items, setItems] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const [seeded, setSeeded] = useState(0);
  if (seed && seed.n !== seeded) {
    setSeeded(seed.n);
    setDraft(seed.text);
  }
  const [now, setNow] = useState(0);
  const seq = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const box = useRef<HTMLTextAreaElement>(null);
  const reduce = useReducedMotion();

  const busy = items.some((x) => x.state === "asking");
  const blocked =
    kit.status === "running"
      ? "Tarama sürüyor. Bitince soru sorabilirsiniz."
      : !kit.corpus
        ? "Bu kit satış ajanından önce hazırlandı. Soru sormak için linki yukarıdan yeniden taratın."
        : null;
  const question = draft.trim();
  const canSend = !blocked && !busy && question.length >= MIN && question.length <= MAX;

  useEffect(() => {
    if (!open) return;
    stick.current = true;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setNow(clock()), 500);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => {
    const el = log.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [items, open, thread.length, scene.live, scene.line]);

  const ask = async (text: string) => {
    const q = text.trim();
    if (blocked || busy || q.length < MIN || q.length > MAX) return;
    const id = ++seq.current;
    const startedAt = clock();
    setNow(startedAt);
    setItems((xs) => [...xs, { id, question: q, state: "asking", startedAt }]);
    setDraft("");
    const settle = (patch: Partial<Exchange>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    const history = items
      .filter((x) => x.state === "done" && x.result && !x.result.fallback)
      .slice(-3)
      .map((x) => ({ question: x.question, answer: x.result!.sentences.map((s) => s.text).join(" ") }));
    try {
      const res = await fetch(`/api/kits/${kit.id}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new AskError(typeof body?.error === "string" ? body.error : "Ajan şu an cevap veremedi. Bir kez daha deneyin.");
      settle({ state: "done", result: body as AskResult });
    } catch (e) {
      settle({ state: "failed", error: e instanceof AskError ? e.message : SERVER_DOWN });
    }
  };

  useImperativeHandle(ref, () => ({
    send: (text: string) => {
      if (blocked || busy) setDraft(text.slice(0, MAX));
      else ask(text);
    },
  }));

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          id={ASK_PANEL_ID}
          aria-label="Pişti ajanı"
          className="fixed inset-x-0 top-0 bottom-11 z-[35] flex flex-col border-ink bg-paper shadow-[-22px_0_44px_-28px_rgb(23_32_27/0.55)] sm:left-auto sm:w-[440px] sm:border-l lg:top-16"
          initial={reduce ? { opacity: 0 } : { x: "100%" }}
          animate={reduce ? { opacity: 1 } : { x: 0 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0.12 } } : { x: "100%", transition: { duration: 0.2, ease: EASE } }}
          transition={{ duration: reduce ? 0.15 : 0.28, ease: EASE }}
        >
          <div className="flex flex-none items-start gap-3 border-b border-rule bg-sheet px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <h2 className="text-[1.05rem] font-bold">Pişti ajanı</h2>
              <p className="mt-0.5 text-[0.8rem] leading-[1.45] text-ink-2">Cevap yalnız bu kitin doğrulanmış verisinden yazılır. Kaynağı olmayan cümleyi kod siler.</p>
            </div>
            <button type="button" onClick={onClose} className="btn ml-auto h-8 min-h-0 flex-none border border-rule px-2.5 text-[0.8rem] hover:border-ink-2">
              Kapat
            </button>
          </div>

          <div
            ref={log}
            role="log"
            aria-live="polite"
            aria-label="Ajanla sohbet"
            onScroll={(e) => {
              const el = e.currentTarget;
              stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }}
            className="scroll-quiet min-h-0 flex-1 overflow-auto px-4 py-4 sm:px-5"
          >
            <AgentThread kit={kit} scene={scene} thread={thread} now={kitNow} />
            {items.length === 0 ? (
              !blocked && (
                <div className="arrive mt-5 border-t border-rule pt-4">
                  <p className="text-[0.86rem] text-ink-2">Ajan üç soruyu bu kitin verisiyle, kaynak göstererek cevaplar. Birini seçin ya da kendi sorunuzu yazın:</p>
                  <ul className="mt-2.5 space-y-1.5">
                    {EXAMPLES.map((q) => (
                      <li key={q}>
                        <button
                          type="button"
                          onClick={() => ask(q)}
                          className="w-full rounded-[10px] border border-rule bg-sheet px-3 py-2 text-left text-[0.88rem] font-medium transition-colors duration-150 hover:border-ink-2 active:bg-paper"
                        >
                          {q}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            ) : (
              <ol className="mt-5 space-y-6 border-t border-rule pt-4">
                {items.map((x) => (
                  <li key={x.id}>
                    <p className="ml-auto w-fit max-w-[88%] rounded-[14px] rounded-br-[4px] bg-ink px-3.5 py-2 text-[0.9rem] leading-[1.4] font-medium text-sheet">{x.question}</p>
                    <div className="mt-2.5">
                      {x.state === "asking" && (
                        <p className="flex items-center gap-2 text-[0.84rem] text-ink-2">
                          <span className="relative h-2 w-2 flex-none rounded-full bg-ink">
                            <span className="pulse absolute inset-0" aria-hidden />
                          </span>
                          Ajan kit verisinde arıyor
                          <span className="num text-ink-3">{secs(Math.max(0, now - x.startedAt))}</span>
                        </p>
                      )}
                      {x.state === "failed" && (
                        <div className="rounded-[12px] border border-complaint/40 bg-sheet px-3.5 py-2.5 text-[0.86rem]">
                          <p className="text-complaint">{x.error}</p>
                          <button type="button" disabled={busy || Boolean(blocked)} onClick={() => ask(x.question)} className="btn btn-line mt-2 h-8 min-h-0 px-3 text-[0.8rem]">
                            Yeniden sor
                          </button>
                        </div>
                      )}
                      {x.state === "done" && x.result && <AnswerCard kit={kit} result={x.result} />}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <form
            className="flex-none border-t border-rule bg-sheet px-4 py-3 sm:px-5"
            onSubmit={(e) => {
              e.preventDefault();
              ask(draft);
            }}
          >
            <div className="flex items-baseline justify-between">
              <label htmlFor="kite-sor-input" className="text-[0.78rem] font-semibold text-ink-2">
                Sorunuz
              </label>
              {draft.length > MAX - 60 && (
                <span className="num text-[0.72rem] text-ink-3">
                  {draft.length}/{MAX}
                </span>
              )}
            </div>
            <div className="mt-1 flex items-end gap-2">
              <textarea
                id="kite-sor-input"
                ref={box}
                rows={2}
                maxLength={MAX}
                value={draft}
                disabled={Boolean(blocked)}
                aria-describedby={blocked ? "kite-sor-blocked" : undefined}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    ask(draft);
                  }
                }}
                className="min-w-0 flex-1 resize-none rounded-[10px] border border-rule-strong bg-white px-3 py-2 text-[1rem] leading-[1.4] sm:text-[0.9rem] outline-offset-2 placeholder:text-ink-3 disabled:bg-paper disabled:text-ink-3"
                placeholder="Örnek: Bu ürünü kim, neden iade ediyor?"
              />
              <button type="submit" disabled={!canSend} className="btn btn-ink h-[42px] min-h-0 flex-none px-4 text-[0.9rem]">
                Sor
              </button>
            </div>
            {blocked && (
              <p id="kite-sor-blocked" className="mt-1.5 text-[0.78rem] text-ink-2">
                {blocked}
              </p>
            )}
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function citedSources(result: AskResult): SourceRef[] {
  const seen = new Map<string, SourceRef>();
  for (const s of result.sentences) for (const r of s.sources) if (!seen.has(r.id)) seen.set(r.id, r);
  return [...seen.values()];
}

function stepSay(kit: Kit, r: SourceRef): string {
  const n = kit.steps.findIndex((s) => s.id === r.step) + 1;
  return n > 0 ? `Adım ${n}: ${r.stepLabel}` : r.stepLabel;
}

function SourceLinks({ urls, className }: { urls: string[]; className: string }) {
  const bySite = new Map<string, string>();
  for (const u of urls) if (!bySite.has(host(u))) bySite.set(host(u), u);
  const shown = [...bySite].slice(0, 4);
  return (
    <>
      {shown.map(([site, u]) => (
        <a key={u} href={u} target="_blank" rel="noreferrer" title={u} className={`mr-1.5 inline-flex items-center gap-0.5 whitespace-nowrap underline underline-offset-2 ${className}`}>
          {site}
          {arrow}
        </a>
      ))}
      {urls.length > shown.length && <span className="whitespace-nowrap">toplam {urls.length} sayfa</span>}
    </>
  );
}

function AnswerCard({ kit, result }: { kit: Kit; result: AskResult }) {
  const [back, setBack] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const sources = citedSources(result);
  const numberOf = (id: string) => sources.findIndex((s) => s.id === id) + 1;
  const turn = (edge: number) => (reduce ? { opacity: 0 } : { rotateY: edge, opacity: 0.4 });

  return (
    <AnimatePresence mode="wait" initial={false}>
      {back ? (
        <motion.div
          key="back"
          className="card-back rounded-[14px] border border-kitchen-line px-4 py-3.5 text-kitchen-ink"
          style={{ transformPerspective: 900 }}
          initial={turn(-90)}
          animate={{ rotateY: 0, opacity: 1 }}
          exit={turn(-90)}
          transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[0.95rem] font-bold">Nasıl cevapladı</h3>
            <span className="num font-mono text-[0.7rem] text-kitchen-dim">
              Wiro, {result.model}, {secs(result.ms)}
            </span>
          </div>

          {result.trace.length === 0 ? (
            <p className="mt-2 font-mono text-[0.76rem] text-kitchen-dim">Ajan bu soruda hiçbir araç çağırmadı.</p>
          ) : (
            <ol className="mt-2.5 space-y-3">
              {result.trace.map((t, i) => {
                const input = toolInput(t.input);
                return (
                  <li key={i} className="border-t border-kitchen-line pt-2">
                    <p className="text-[0.84rem] font-semibold">
                      <span className="num mr-1.5 font-mono text-[0.7rem] font-normal text-kitchen-dim">{i + 1}</span>
                      {TOOL_SAY[t.tool] ?? t.tool}
                      <span className="ml-1.5 font-mono text-[0.72rem] font-normal text-kitchen-dim">{t.returned.length} kaynak</span>
                    </p>
                    {input && <p className="mt-0.5 font-mono text-[0.72rem] break-words text-kitchen-dim">{input}</p>}
                    {t.live && (
                      <p className={`mt-0.5 font-mono text-[0.7rem] break-words ${t.live.ok ? "text-kitchen-dim" : "text-[#f0a493]"}`}>
                        {t.live.via}
                        {t.live.ms > 0 ? `, ${secs(t.live.ms)}` : ""}: {t.live.note}
                      </p>
                    )}
                    {t.returned.length > 0 && (
                      <ul className="mt-1.5 space-y-1">
                        {t.returned.map((r) => (
                          <li key={r.id} className="grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-1 text-[0.78rem] leading-[1.4]">
                            <span className="num font-mono text-[0.7rem] text-kitchen-dim">{r.id}</span>
                            <span className="min-w-0">
                              {r.label}{" "}
                              <span className="font-mono text-[0.7rem] text-kitchen-dim">
                                <SourceLinks urls={r.urls} className="decoration-kitchen-line hover:text-kitchen-ink" />
                              </span>
                              <span className="block font-mono text-[0.68rem] text-kitchen-dim">{stepSay(kit, r)}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          <div className="mt-3 border-t border-kitchen-line pt-2">
            <h4 className="text-[0.84rem] font-semibold">Kodun sildiği cümleler</h4>
            {result.dropped.length === 0 ? (
              <p className="mt-0.5 font-mono text-[0.74rem] text-kitchen-dim">Yok. Ajanın yazdığı her cümle denetimden geçti.</p>
            ) : (
              <ul className="mt-1 space-y-1.5">
                {result.dropped.map((d, i) => (
                  <li key={i} className="text-[0.8rem] leading-[1.4]">
                    <s className="text-kitchen-dim decoration-[#e0846f]">{d.text || "(boş)"}</s>
                    <span className="block font-mono text-[0.7rem] text-[#f0a493]">Neden: {d.reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button type="button" onClick={() => setBack(false)} className="btn mt-3 h-8 min-h-0 border border-kitchen-line px-3 text-[0.8rem] text-kitchen-ink hover:border-kitchen-dim">
            Cevaba dön
          </button>
        </motion.div>
      ) : (
        <motion.div
          key="front"
          className="playing-card px-4 py-3.5"
          style={{ transformPerspective: 900 }}
          initial={turn(90)}
          animate={{ rotateY: 0, opacity: 1 }}
          exit={turn(90)}
          transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className={`space-y-2 text-[0.92rem] leading-[1.55] ${result.fallback ? "text-ink-2" : ""}`}>
            {result.sentences.map((s, i) => (
              <p key={i}>
                {s.text}
                {s.sources.map((r) => {
                  const n = numberOf(r.id);
                  const cls = `num ml-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] px-1 align-[0.12em] text-[0.68rem] leading-none font-bold text-ink transition-colors duration-150 ${
                    hot === r.id ? "bg-ink text-sheet" : "bg-marker"
                  }`;
                  const hover = { onMouseEnter: () => setHot(r.id), onMouseLeave: () => setHot(null), onFocus: () => setHot(r.id), onBlur: () => setHot(null) };
                  return r.url ? (
                    <a key={r.id} href={r.url} target="_blank" rel="noreferrer" aria-label={`Kaynak ${n}: ${r.label}`} className={cls} {...hover}>
                      {n}
                    </a>
                  ) : (
                    <span key={r.id} aria-label={`Kaynak ${n}: ${r.label}`} className={cls} onMouseEnter={hover.onMouseEnter} onMouseLeave={hover.onMouseLeave}>
                      {n}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>

          {sources.length > 0 && (
            <ol className="mt-3 border-t border-rule pt-1.5" aria-label="Kaynaklar">
              {sources.map((r, i) => (
                <li
                  key={r.id}
                  className={`-mx-1.5 grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-1.5 rounded-[6px] px-1.5 py-1 text-[0.8rem] leading-[1.4] transition-colors duration-150 ${hot === r.id ? "bg-[var(--marker-soft)]" : ""}`}
                >
                  <span className="num font-bold">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="font-semibold">{r.label}</span>{" "}
                    <span className="text-[0.75rem] text-ink-3">
                      <SourceLinks urls={r.urls} className="decoration-rule-strong hover:text-ink" />
                    </span>
                    <span className="block font-mono text-[0.68rem] text-ink-3">{stepSay(kit, r)}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <button type="button" onClick={() => setBack(true)} className="btn btn-line h-8 min-h-0 px-3 text-[0.8rem]">
              Nasıl cevapladı
            </button>
            {result.dropped.length > 0 && !result.fallback && <span className="text-[0.76rem] text-ink-2">Kod {result.dropped.length} cümleyi sildi.</span>}
            <span className="num ml-auto text-[0.74rem] text-ink-3">{secs(result.ms)}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
