import type { Kit, StepId, ToolCall } from "./kit";
import type { SiteMeta } from "./site-logos";

type Call = ToolCall & { id?: string; state?: "running" };

export type SourceState = "active" | "retrying" | "done" | "failed" | "seen";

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
  via: string | null;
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
      via: null,
    };
  });
  for (const s of seenOn(kit, siteOf)) {
    if (sources.some((x) => x.key === s.key)) continue;
    sources.push({ ...s, state: "seen", searching: false, ended: 0, calls: bySite.get(s.viaKey)?.calls ?? [] });
  }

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

type Seen = { key: string; name: string; host: string; logo: string | null; mono: string; via: string; viaKey: string };

function seenOn(kit: Kit, siteOf: (host: string) => SiteMeta): Seen[] {
  const out = new Map<string, Seen>();
  for (const o of kit.offers ?? []) {
    if (o.isSource) continue;
    const market = siteOf(o.site.split("/")[0].trim());
    const page = siteOf(hostOf(o.url));
    if (market.key === page.key || out.has(market.key)) continue;
    out.set(market.key, {
      key: market.key,
      name: market.name,
      host: market.key.includes(".") ? market.key : "",
      logo: market.logo,
      mono: market.mono,
      via: page.name,
      viaKey: page.key,
    });
  }
  return [...out.values()];
}

export type ThreadSite = { key: string; name: string; host: string; logo: string | null; mono: string; ok: boolean; calls: ToolCall[]; via?: string };

export type ThreadEntry = {
  step: StepId;
  status: "done" | "failed" | "skipped";
  text: string;
  note: string | null;
  sites: ThreadSite[];
  seen: ThreadSite[];
  calls: ToolCall[];
  count: Record<ToolCall["tool"], number>;
  ms: number | null;
};

const SAID: Partial<Record<StepId, { done: string; failed: string }>> = {
  source: { done: "Linki okudum, planı çıkardım", failed: "Linki okuyamadım" },
  discover: { done: "Aynı ürünü diğer sitelerde aradım", failed: "Diğer sitelerde arama yapamadım" },
  sources: { done: "Bulduğum sayfalardan fiyatları ve yorumları topladım", failed: "Bulduğum sayfaları okuyamadım" },
  analysis: { done: "Müşteri sesini çıkardım", failed: "Müşteri sesini çıkaramadım" },
  signals: { done: "İade ve şikâyet nedenlerini saydım", failed: "İade ve şikâyet nedenlerini sayamadım" },
  copy: { done: "Ürün sayfası metnini yazdım", failed: "Ürün sayfası metnini yazamadım" },
  fixes: { done: "Sayfanız için değişiklikleri çıkardım", failed: "Sayfanız için değişiklik çıkaramadım" },
  image: { done: "Gerçek fotoğraftan kullanım sahnesini ürettim", failed: "Kullanım sahnesini üretemedim" },
  video: { done: "Sahneden 5 saniyelik videoyu ürettim", failed: "Videoyu üretemedim" },
};

export function threadOf(kit: Kit, siteOf: (host: string) => SiteMeta): ThreadEntry[] {
  const calls = (kit.calls ?? []) as Call[];
  const order = (i: number) => {
    const s = kit.steps[i];
    return s.endedAt ?? s.startedAt ?? Number.POSITIVE_INFINITY;
  };
  const entries = kit.steps
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.status === "done" || s.status === "failed" || s.status === "skipped")
    .sort((a, b) => order(a.i) - order(b.i) || a.i - b.i)
    .map(({ s }): ThreadEntry => {
      const own = calls.filter((c) => c.step === s.id);
      const sites = new Map<string, ThreadSite>();
      for (const c of own) {
        if (c.tool !== "Scrape.do") continue;
        const host = hostOf(c.target);
        if (!host.includes(".")) continue;
        const meta = siteOf(host);
        const prev = sites.get(meta.key);
        const ok = c.state !== "running" && c.ok;
        sites.set(meta.key, { key: meta.key, name: meta.name, host: prev?.host ?? host, logo: meta.logo, mono: meta.mono, ok, calls: [...(prev?.calls ?? []), c] });
      }
      const said = SAID[s.id];
      const status = s.status as ThreadEntry["status"];
      return {
        step: s.id,
        status,
        text: status === "skipped" ? `Bu adımı atladım: ${s.label}` : said ? said[status] : s.label,
        note: s.note ?? null,
        sites: [...sites.values()],
        seen: [],
        calls: own,
        count: {
          "Scrape.do": own.filter((c) => c.tool === "Scrape.do").length,
          Wiro: own.filter((c) => c.tool === "Wiro").length,
          fal: own.filter((c) => c.tool === "fal").length,
        },
        ms: s.startedAt != null && s.endedAt != null ? s.endedAt - s.startedAt : null,
      };
    });
  const opened = new Set(entries.flatMap((m) => m.sites.map((x) => x.key)));
  for (const s of seenOn(kit, siteOf)) {
    if (opened.has(s.key)) continue;
    const home = entries.findLast((m) => m.sites.some((x) => x.key === s.viaKey));
    const page = home?.sites.find((x) => x.key === s.viaKey);
    if (home && page) home.seen.push({ key: s.key, name: s.name, host: s.host, logo: s.logo, mono: s.mono, ok: true, calls: page.calls, via: s.via });
  }
  return entries;
}
