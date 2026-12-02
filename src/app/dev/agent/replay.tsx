"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import { AgentPuck, AgentStage, useAgentScene } from "@/app/kit/[id]/parts/agent-table";
import { AgentThread } from "@/app/kit/[id]/parts/agent-thread";
import { Workbench } from "@/app/kit/[id]/workbench";
import { threadOf } from "@/lib/agent-scene";
import { newKit, type Kit, type StepId, type ToolCall } from "@/lib/kit";
import { siteMeta } from "@/lib/site-logos";

type Live = ToolCall & { id?: string; state?: "running" };
type Event = [at: number, apply: (k: Kit, ms: number) => void];

const SCENE_IMAGE =
  "data:image/svg+xml," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 30"><rect width="24" height="30" fill="#f8e98c"/><rect x="7" y="9" width="10" height="13" rx="2" fill="#17201b"/></svg>');

const step = (k: Kit, id: StepId, status: "running" | "done", ms: number) => {
  const s = k.steps.find((x) => x.id === id)!;
  s.status = status;
  if (status === "running") s.startedAt = ms;
  else s.endedAt = ms;
};
const textStep = (k: Kit) => k.steps.find((s) => s.status === "running" && s.id !== "image" && s.id !== "video")?.id;
const begin = (id: string, target: string, what = "Sayfayı çek"): Event[1] => (k, ms) => {
  (k.calls as Live[]).push({ at: ms, step: textStep(k), tool: "Scrape.do", what, target, ms: null, ok: true, id, state: "running" });
};
const end = (id: string, took: number, ok = true, meta = "HTTP 200, 1 kredi, 412 KB"): Event[1] => (k, ms) => {
  const c = (k.calls as Live[]).find((x) => x.id === id)!;
  delete c.state;
  Object.assign(c, { at: ms, ms: took, ok, meta });
};
const wiro = (what: string, took: number, model = "google/gemini-3-5-flash-lite", step?: StepId): Event[1] => (k, ms) => {
  k.calls!.push({ at: ms, step: step ?? textStep(k), tool: "Wiro", what, target: model, ms: took, ok: true, meta: "3.412 token" });
};

const SCRIPT: Event[] = [
  [0.0, (k, ms) => step(k, "source", "running", ms)],
  [0.1, begin("a1", "arzum.com.tr/minio-turk-kahvesi-makinesi")],
  [1.7, end("a1", 1600)],
  [4.0, wiro("Ürünü tanı, arama planı yap", 2300)],
  [4.0, (k, ms) => { step(k, "source", "done", ms); step(k, "discover", "running", ms); step(k, "image", "running", ms); k.media.image = { status: "running", startedAt: ms }; }],
  [4.2, begin("s1", "akakce.com/arama/?q=arzum+okka+minio")],
  [4.2, begin("s2", "hepsiburada.com/ara?q=arzum+okka+minio")],
  [4.3, begin("s3", "trendyol.com/sr?q=arzum+okka+minio")],
  [4.3, begin("s4", "amazon.com.tr/s?k=arzum+okka+minio")],
  [5.4, end("s1", 1200)],
  [5.6, wiro("Sahneyi yorumlardan seç", 1500, undefined, "image")],
  [5.6, (k, ms) => { k.media.image = { status: "running", startedAt: ms, requestId: "fx-image", statusUrl: "fx", responseUrl: "fx", model: "fal-ai/nano-banana/edit" }; }],
  [5.9, end("s2", 1700)],
  [6.3, end("s3", 2000, false, "HTTP 200, 1 kredi, içerik yok")],
  [6.4, begin("s3b", "trendyol.com/sr?q=arzum+okka+minio", "Sayfayı tarayıcıyla çek")],
  [7.0, end("s4", 2700)],
  [9.0, end("s3b", 2600)],
  [11.0, wiro("Aynı ürünü seç", 2000)],
  [11.0, (k, ms) => { step(k, "discover", "done", ms); step(k, "sources", "running", ms); }],
  [11.1, begin("p1", "akakce.com/turk-kahvesi-makinesi/en-ucuz-arzum-okka-minio-fiyati,1.html")],
  [11.1, begin("p2", "hepsiburada.com/arzum-okka-minio-pm-HB00000")],
  [11.2, begin("p3", "cimri.com/turk-kahvesi-makinesi/en-ucuz-arzum-okka-minio-fiyatlari,2")],
  [11.2, begin("p4", "n11.com/urun/arzum-okka-minio-123")],
  [12.0, (k, ms) => { step(k, "image", "done", ms); k.media.image = { ...k.media.image, status: "done", url: SCENE_IMAGE, endedAt: ms }; step(k, "video", "running", ms); k.media.video = { status: "running", startedAt: ms, requestId: "fx-video", statusUrl: "fx", responseUrl: "fx", model: "minimax/h3-max/image-to-video" }; }],
  [12.3, end("p1", 1200)],
  [12.4, (k) => {
    const page = "https://www.akakce.com/turk-kahvesi-makinesi/en-ucuz-arzum-okka-minio-fiyati,1.html";
    const via = { url: page, seller: "Akakçe üzerinden", inStock: true, isSource: false };
    k.offers.push({ ...via, site: "A101", price: 2249 }, { ...via, site: "idefix/OrnekShop", price: 2499 }, { ...via, site: "Pazarama/ornekshop", price: 2519 }, { ...via, site: "Pttavm/ORNEKAVM", price: 2520 });
  }],
  [12.8, end("p2", 1700)],
  [13.2, end("p3", 2000, false, "HTTP 403, 1 kredi, içerik yok")],
  [13.6, end("p4", 2400)],
  [16.0, wiro("Fiyat ve yorumları oku", 2400)],
  [16.0, (k, ms) => { step(k, "sources", "done", ms); step(k, "analysis", "running", ms); }],
  [20.0, wiro("Müşteri sesini çıkar", 4000, "claude/sonnet-5")],
  [20.0, (k, ms) => { step(k, "analysis", "done", ms); step(k, "copy", "running", ms); }],
  [20.5, (k, ms) => { step(k, "video", "done", ms); k.media.video = { ...k.media.video, status: "done", url: "fx", endedAt: ms }; }],
  [23.0, wiro("Sayfa metnini yaz", 3000, "claude/sonnet-5")],
  [23.0, (k, ms) => { step(k, "copy", "done", ms); step(k, "fixes", "running", ms); }],
  [25.5, wiro("Sayfa değişikliklerini çıkar", 2500, "claude/sonnet-5")],
  [25.5, (k, ms) => { step(k, "fixes", "done", ms); k.status = "done"; }],
];
const LENGTH = 27;

function kitAt(start: number, t: number): Kit {
  const kit = newKit("prova", "https://www.arzum.com.tr/minio-turk-kahvesi-makinesi");
  kit.createdAt = start;
  for (const [at, apply] of SCRIPT) if (at <= t) apply(kit, start + at * 1000);
  kit.updatedAt = start + t * 1000;
  return kit;
}

export function Replay() {
  const [run, setRun] = useState<{ start: number; t: number; seen: number; still: boolean; screen: boolean } | null>(null);
  const [speed, setSpeed] = useState(1);
  const clock = useRef({ start: 0, t: 0, released: false });

  useEffect(() => {
    const timer = setInterval(() => {
      const c = clock.current;
      const query = new URLSearchParams(location.search);
      const hold = query.get("t");
      if (!c.start) c.start = Date.now();
      c.t = hold !== null && !c.released ? Number(hold) || 0 : Math.min(LENGTH, c.t + 0.1 * speed);
      const poll = Number(query.get("poll")) || 0;
      const seen = poll ? Math.floor((c.t * 1000) / poll) * (poll / 1000) : c.t;
      setRun({ start: c.start, t: c.t, seen, still: query.get("still") === "1", screen: query.get("screen") === "1" });
    }, 100);
    return () => clearInterval(timer);
  }, [speed]);

  const restart = () => {
    clock.current = { start: 0, t: 0, released: true };
    setRun(null);
  };

  const kit = useMemo(() => (run ? kitAt(run.start, run.seen) : null), [run?.start, run?.seen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (kit && run?.screen) {
    return (
      <MotionConfig reducedMotion={run.still ? "always" : "user"}>
        <Workbench initial={kit} />
      </MotionConfig>
    );
  }

  return (
    <main className="mx-auto max-w-[640px] px-5 py-14">
      <h1 className="font-display text-[1.9rem] font-bold">Ajan provası</h1>
      <p className="mt-2 text-ink-2">
        Bu sayfa örnek bir olay akışını oynatır. Kit ekranında aynı bileşen backend&apos;in yazdığı çağrılarla çalışır.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-ink" onClick={restart}>
          Baştan oynat
        </button>
        <button type="button" className="btn btn-line" onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 0.5 : 1))}>
          Hız: {String(speed).replace(".", ",")}×
        </button>
        <span className="num font-mono text-sm text-ink-3">{run ? run.t.toFixed(1).replace(".", ",") : "0,0"} sn</span>
      </div>
      {kit && run && (
        <MotionConfig reducedMotion={run.still ? "always" : "user"}>
          <Rehearsal kit={kit} now={run.start + run.t * 1000} />
        </MotionConfig>
      )}
    </main>
  );
}

function Rehearsal({ kit, now }: { kit: Kit; now: number }) {
  const scene = useAgentScene(kit, now);
  const thread = useMemo(() => threadOf(kit, siteMeta), [kit]);
  return (
    <div className="mt-6 space-y-5">
      <div className="aspect-[4/3] overflow-hidden rounded-[14px] border border-rule bg-sheet">
        <AgentStage scene={scene} />
      </div>
      <div className="max-w-[440px] rounded-[14px] border border-rule bg-paper px-4 py-4">
        <AgentThread kit={kit} scene={scene} thread={thread} now={now} />
      </div>
      <AgentPuck scene={scene} unread={0} hidden={false} onOpen={() => undefined} />
    </div>
  );
}
