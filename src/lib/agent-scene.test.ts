import { test } from "node:test";
import assert from "node:assert/strict";
import { newKit, type Kit, type StepId, type ToolCall } from "./kit.ts";
import { sceneOf as sceneWith, threadOf } from "./agent-scene.ts";
import { siteMeta } from "./site-logos.ts";

const sceneOf = (kit: Kit, now: number) => sceneWith(kit, now, siteMeta);

const T0 = 1_000_000;

function kitWith(calls: (Partial<ToolCall> & { state?: "running"; id?: string })[], running: StepId[] = ["discover"]): Kit {
  const kit = newKit("k1", "https://www.arzum.com.tr/minio");
  kit.calls = calls.map((c, i) => ({ at: T0 + i, tool: "Scrape.do", what: "Sayfayı çek", target: "trendyol.com/x-p-1", ms: 900, ok: true, ...c }) as ToolCall);
  for (const s of kit.steps) if (running.includes(s.id)) s.status = "running";
  return kit;
}

test("a call in flight makes its site active and the agent read it", () => {
  const scene = sceneOf(kitWith([{ target: "trendyol.com/sr?q=okka", ms: null, state: "running", id: "a" }]), T0 + 500);
  assert.equal(scene.sources.length, 1);
  assert.equal(scene.sources[0].state, "active");
  assert.equal(scene.sources[0].name, "Trendyol");
  assert.equal(scene.focus, scene.sources[0].key);
  assert.equal(scene.mood, "reading");
  assert.equal(scene.line, "Trendyol içinde ürünü arıyor");
  assert.equal(scene.tools.scrape.active, true);
  assert.equal(scene.tools.wiro.active, false);
});

test("a finished call settles the site; with no page in flight Wiro is the one working", () => {
  const scene = sceneOf(kitWith([{ target: "hepsiburada.com/ara?q=okka" }]), T0 + 5_000);
  assert.equal(scene.sources[0].state, "done");
  assert.equal(scene.tools.scrape.active, false);
  assert.equal(scene.tools.wiro.active, true);
  assert.equal(scene.mood, "thinking");
  assert.equal(scene.line, "Aynı ürünü diğer sitelerde eşleştiriyor");
});

test("a failed fetch followed by a new one in flight is a retry", () => {
  const scene = sceneOf(
    kitWith([
      { target: "amazon.com.tr/dp/B07", ok: false, meta: "içerik yok" },
      { target: "amazon.com.tr/dp/B07", what: "Sayfayı tarayıcıyla çek", ms: null, state: "running", id: "b" },
    ]),
    T0 + 600,
  );
  assert.equal(scene.sources[0].state, "retrying");
  assert.equal(scene.mood, "retry");
  assert.match(scene.line, /^Amazon yanıt vermedi/);
});

test("a failed fetch with nothing after it leaves the site failed", () => {
  const scene = sceneOf(kitWith([{ target: "cimri.com/arama?q=okka", ok: false }]), T0 + 10_000);
  assert.equal(scene.sources[0].state, "failed");
});

test("several pages in flight are all active and named in the line", () => {
  const scene = sceneOf(
    kitWith([
      { target: "akakce.com/arama/?q=okka", ms: null, state: "running", id: "a" },
      { target: "hepsiburada.com/ara?q=okka", ms: null, state: "running", id: "b" },
    ]),
    T0 + 300,
  );
  assert.deepEqual(scene.sources.map((s) => s.state), ["active", "active"]);
  assert.match(scene.line, /^2 siteyi aynı anda okuyor/);
});

test("a start entry that never ended is not shown as active on a finished kit", () => {
  const kit = kitWith([{ ms: null, state: "running", id: "a" }], []);
  kit.status = "done";
  const scene = sceneOf(kit, T0 + 1_000);
  assert.equal(scene.live, false);
  assert.equal(scene.sources[0].state, "done");
  assert.equal(scene.mood, "done");
});

test("the image step is Wiro until fal accepts the job, then it is fal", () => {
  const kit = kitWith([], ["image"]);
  kit.media.image = { status: "running", startedAt: T0 };
  let scene = sceneOf(kit, T0 + 100);
  assert.equal(scene.making, null);
  assert.equal(scene.tools.wiro.active, true);
  assert.equal(scene.line, "Sahneyi yorumlardan seçiyor");

  kit.media.image = { status: "running", startedAt: T0, requestId: "r1", statusUrl: "s", responseUrl: "r" };
  scene = sceneOf(kit, T0 + 200);
  assert.equal(scene.making, "image");
  assert.equal(scene.tools.fal.active, true);
  assert.equal(scene.mood, "creating");
});

test("pipeline notes without a URL do not become sources", () => {
  const scene = sceneOf(kitWith([{ what: "Yedek tur: ikinci sorgu", target: "arzum okka minio", ms: null }]), T0 + 100);
  assert.equal(scene.sources.length, 0);
});

function kitWithSteps(): Kit {
  const kit = newKit("k2", "https://www.arzum.com.tr/minio");
  const at = (id: StepId) => kit.steps.find((s) => s.id === id)!;
  Object.assign(at("source"), { status: "done", startedAt: T0, endedAt: T0 + 4_000, note: "Ürün tanındı" });
  Object.assign(at("image"), { status: "done", startedAt: T0 + 4_000, endedAt: T0 + 12_000 });
  Object.assign(at("discover"), { status: "done", startedAt: T0 + 4_000, endedAt: T0 + 11_000 });
  Object.assign(at("sources"), { status: "failed", startedAt: T0 + 11_000, endedAt: T0 + 16_000, note: "Wiro timeout" });
  Object.assign(at("analysis"), { status: "running", startedAt: T0 + 16_000 });
  Object.assign(at("video"), { status: "skipped", note: "Görsel yok" });
  kit.calls = [
    { at: T0 + 1_700, step: "source", tool: "Scrape.do", what: "Sayfayı çek", target: "arzum.com.tr/minio", ms: 1600, ok: true },
    { at: T0 + 4_000, step: "source", tool: "Wiro", what: "Ürünü tanı", target: "gemini", ms: 2300, ok: true },
    { at: T0 + 5_400, step: "discover", tool: "Scrape.do", what: "Ara", target: "trendyol.com/sr?q=okka", ms: 1200, ok: false },
    { at: T0 + 9_000, step: "discover", tool: "Scrape.do", what: "Ara", target: "trendyol.com/sr?q=okka", ms: 2600, ok: true },
    { at: T0 + 7_000, step: "discover", tool: "Scrape.do", what: "Ara", target: "amazon.com.tr/s?k=okka", ms: 2700, ok: false },
    { at: T0 + 10_000, step: "discover", tool: "Wiro", what: "Aynı ürünü seç", target: "gemini", ms: 2000, ok: true },
    { at: T0 + 10_500, step: "discover", tool: "Scrape.do", what: "Not", target: "arzum okka minio", ms: 10, ok: true },
  ];
  return kit;
}

test("the thread holds the finished steps in the order they ended, in the agent's words", () => {
  const thread = threadOf(kitWithSteps(), siteMeta);
  assert.deepEqual(
    thread.map((m) => [m.step, m.status]),
    [
      ["source", "done"],
      ["discover", "done"],
      ["image", "done"],
      ["sources", "failed"],
      ["video", "skipped"],
    ],
  );
  assert.equal(thread[0].text, "Linki okudum, planı çıkardım");
  assert.equal(thread[0].note, "Ürün tanındı");
  assert.equal(thread[3].text, "Bulduğum sayfaları okuyamadım");
  assert.equal(thread[3].note, "Wiro timeout");
  assert.match(thread[4].text, /^Bu adımı atladım/);
});

test("a thread entry lists the sites of its step once, with how the last call went", () => {
  const discover = threadOf(kitWithSteps(), siteMeta).find((m) => m.step === "discover")!;
  assert.deepEqual(
    discover.sites.map((s) => [s.name, s.ok]),
    [
      ["Trendyol", true],
      ["Amazon", false],
    ],
  );
  assert.equal(discover.calls.length, 5);
  assert.deepEqual(discover.count, { "Scrape.do": 4, Wiro: 1, fal: 0 });
  assert.equal(discover.ms, 7_000);
});

function kitWithAkakce(): Kit {
  const kit = kitWith(
    [
      { step: "source", target: "hepsiburada.com/stanley-pm-HBC00006Q7YW3" },
      { step: "source", target: "x.hepsiburada.com/yorumlar" },
      { step: "sources", target: "x.trendyol.com/yorumlar" },
      { step: "sources", target: "trendyol.com/stanley/classic-p-355252165" },
      { step: "sources", target: "akakce.com/termos/en-ucuz-stanley-classic-fiyati,76545609.html" },
    ],
    [],
  );
  kit.status = "done";
  for (const s of kit.steps) if (s.id === "source" || s.id === "sources") Object.assign(s, { status: "done", startedAt: T0, endedAt: s.id === "source" ? T0 + 1 : T0 + 2 });
  const akakce = "https://www.akakce.com/termos/en-ucuz-stanley-classic-fiyati,76545609.html";
  kit.offers = [
    { site: "Hepsiburada", url: "https://www.hepsiburada.com/stanley-pm-HBC00006Q7YW3", seller: null, price: 2649, inStock: true, isSource: true },
    { site: "A101", url: akakce, seller: "Akakçe üzerinden", price: 2249, inStock: true, isSource: false },
    { site: "idefix/OrnekShop", url: akakce, seller: "Akakçe üzerinden", price: 2499, inStock: true, isSource: false },
    { site: "Hepsiburada/Ornek Trend Shop", url: akakce, seller: "Akakçe üzerinden", price: 2501, inStock: true, isSource: false },
    { site: "Pttavm/ORNEKAVM", url: akakce, seller: "Akakçe üzerinden", price: 2520, inStock: true, isSource: false },
    { site: "Pttavm/Ornek Teknoloji", url: akakce, seller: "Akakçe üzerinden", price: 2549, inStock: true, isSource: false },
    { site: "Trendyol", url: "https://www.trendyol.com/stanley/classic-p-355252165", seller: null, price: 3632, inStock: true, isSource: false },
  ];
  return kit;
}

test("review and API hosts count as their shop, so each shop gets one card", () => {
  const scene = sceneOf(kitWithAkakce(), T0 + 10_000);
  const opened = scene.sources.filter((s) => s.state !== "seen");
  assert.deepEqual(
    opened.map((s) => [s.name, s.calls.length]),
    [
      ["Hepsiburada", 2],
      ["Trendyol", 2],
      ["Akakçe", 1],
    ],
  );
});

test("marketplaces listed on Akakçe join the table as seen, once each, not the ones already opened", () => {
  const scene = sceneOf(kitWithAkakce(), T0 + 10_000);
  const seen = scene.sources.filter((s) => s.state === "seen");
  assert.deepEqual(
    seen.map((s) => [s.name, s.via]),
    [
      ["A101", "Akakçe"],
      ["idefix", "Akakçe"],
      ["PttAVM", "Akakçe"],
    ],
  );
  assert.equal(seen[0].calls[0].target, "akakce.com/termos/en-ucuz-stanley-classic-fiyati,76545609.html");
});

test("the chat names the seen marketplaces under the message that read the comparison page", () => {
  const thread = threadOf(kitWithAkakce(), siteMeta);
  const sources = thread.find((m) => m.step === "sources")!;
  assert.deepEqual(sources.sites.map((s) => s.name), ["Trendyol", "Akakçe"]);
  assert.deepEqual(sources.seen.map((s) => s.name), ["A101", "idefix", "PttAVM"]);
  assert.equal(thread.find((m) => m.step === "source")!.seen.length, 0);
});
