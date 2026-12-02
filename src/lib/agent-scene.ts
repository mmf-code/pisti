import type { Kit, StepId, ToolCall } from "./kit";
import type { SiteMeta } from "./site-logos";

type Call = ToolCall & { id?: string; state?: "running" };

export type SourceState = "active" | "retrying" | "done" | "failed";

export type SceneSource = {
  key: string;
  name: string;
  host: string;
  logo: string | null;
  mono: string;
  state: SourceState;
  searching: boolean;
  ended: number;
  calls: ToolCall[];
};

export type ToolId = "scrape" | "wiro" | "fal";

export type SceneTool = {
  id: ToolId;
  name: string;
  host: string;
  active: boolean;
  failed: boolean;
  calls: ToolCall[];
};

export type Mood = "idle" | "reading" | "thinking" | "creating" | "error" | "retry" | "done";

export type Scene = {
  live: boolean;
  sources: SceneSource[];
  tools: Record<ToolId, SceneTool>;
  mood: Mood;
  focus: string | null;
  line: string;
  making: "image" | "video" | null;
  imageUrl: string | null;
  videoReady: boolean;
  finished: number;
  resultsIn: boolean;
};

const STALE_MS = 90_000;
const ERROR_MS = 2_500;

const THINKING: Partial<Record<StepId, string>> = {
  source: "Linki okuyup plan yapıyor",
  discover: "Aynı ürünü diğer sitelerde eşleştiriyor",
  sources: "Fiyatları ve yorumları ayıklıyor",
  analysis: "Müşteri sesini çıkarıyor",
  signals: "İade ve şikâyet nedenlerini sayıyor",
  copy: "Sayfa metnini yazıyor",
  fixes: "Sayfanız için değişiklikleri çıkarıyor",
  signals: "İade ve şikâyet sinyallerini çıkarıyor",
  image: "Sahneyi yorumlardan seçiyor",
  video: "Videoyu hazırlıyor",
};

export function isLive(kit: Kit): boolean {
  return kit.status === "running" || kit.media.image.status === "running" || kit.media.video.status === "running";
}

function hostOf(target: string): string {
  return target.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?…]/)[0].toLowerCase();
}

const SEARCH_PATH = /\/(ara|arama|sr|search|s)([/?]|$)|[?&](q|k|query|text)=/i;

export function sceneOf(kit: Kit, now: number, siteOf: (host: string) => SiteMeta): Scene {
  const live = isLive(kit);
  const calls = (kit.calls ?? []) as Call[];
  const running = (c: Call) => c.state === "running" && live && now - c.at < STALE_MS;

  const bySite = new Map<string, { host: string; calls: Call[] }>();
  for (const c of calls) {
    if (c.tool !== "Scrape.do") continue;
    const host = hostOf(c.target);
    if (!host.includes(".")) continue;
    const key = siteOf(host).key;
    const entry = bySite.get(key) ?? { host, calls: [] };
    entry.calls.push(c);
    bySite.set(key, entry);
  }
  const sources: SceneSource[] = [...bySite.entries()].map(([key, { host, calls: own }]) => {
    const meta = siteOf(host);
    const inFlight = own.filter(running);
    const ended = own.filter((c) => c.state !== "running");
    const last = ended[ended.length - 1];
    const state: SourceState = inFlight.length
      ? ended.some((c) => !c.ok) ? "retrying" : "active"
      : !last || last.ok ? "done" : "failed";
    return {
      key,
      name: meta.name,
      host,
      logo: meta.logo,
      mono: meta.mono,
      state,
      searching: inFlight.length ? inFlight.some((c) => SEARCH_PATH.test(c.target)) : Boolean(last && SEARCH_PATH.test(last.target)),
      ended: ended.length,
      calls: own,
    };
  });

  const reading = sources.filter((s) => s.state === "active" || s.state === "retrying");
  const runningSteps = live ? kit.steps.filter((s) => s.status === "running") : [];
  const image = kit.media.image;
  const video = kit.media.video;
  const making = live && video.status === "running" && video.requestId ? "video" : live && image.status === "running" && image.requestId ? "image" : null;
  const wiroStep = runningSteps.find((s) => s.id !== "video" && (s.id !== "image" || !image.requestId));
  const wiroActive = Boolean(wiroStep) && reading.length === 0;

  const tool = (id: ToolId, name: string, host: string, active: boolean): SceneTool => {
    const own = calls.filter((c) => c.tool === name);
    const ended = own.filter((c) => c.state !== "running");
    return { id, name, host, active, failed: ended.length > 0 && !ended[ended.length - 1].ok, calls: own };
  };
  const tools: Record<ToolId, SceneTool> = {
    scrape: tool("scrape", "Scrape.do", "scrape.do", reading.length > 0),
    wiro: tool("wiro", "Wiro", "wiro.ai", wiroActive),
    fal: tool("fal", "fal", "fal.ai", making !== null),
  };

  const ended = calls.filter((c) => c.state !== "running");
  const lastEnded = ended[ended.length - 1];
  const freshError = live && lastEnded && !lastEnded.ok && now - lastEnded.at < ERROR_MS;
  const retrying = reading.filter((s) => s.state === "retrying");
  const focus = reading.length ? reading[reading.length - 1].key : null;

  let mood: Mood;
  let line: string;
  if (!live) {
    mood = kit.status === "failed" ? "error" : "done";
    line = kit.status === "failed" ? "Tarama yarıda kaldı" : "Pişti. Kit hazır";
  } else if (retrying.length) {
    mood = "retry";
    line = `${retrying[retrying.length - 1].name} yanıt vermedi, yeniden deniyor`;
  } else if (reading.length) {
    mood = freshError ? "error" : "reading";
    const names = reading.map((s) => s.name);
    line =
      reading.length === 1
        ? reading[0].searching ? `${names[0]} içinde ürünü arıyor` : `${names[0]} sayfasını okuyor`
        : `${reading.length} siteyi aynı anda okuyor: ${names.slice(0, 3).join(", ")}${names.length > 3 ? "…" : ""}`;
  } else if (wiroActive && wiroStep) {
    mood = freshError ? "error" : "thinking";
    line = THINKING[wiroStep.id] ?? wiroStep.label;
  } else if (making) {
    mood = "creating";
    line = making === "image" ? "Gerçek fotoğraftan kullanım sahnesini üretiyor" : "Sahneden 5 saniyelik videoyu üretiyor";
  } else {
    mood = freshError ? "error" : "idle";
    line = "Sıradaki işe geçiyor";
  }

  return {
    live,
    sources,
    tools,
    mood,
    focus,
    line,
    making,
    imageUrl: image.url ?? null,
    videoReady: Boolean(video.url),
    finished: ended.length,
    resultsIn: Boolean(kit.voice) || kit.steps.some((s) => s.id === "analysis" && (s.status === "done" || s.status === "failed")),
  };
}
