import { test } from "node:test";
import assert from "node:assert/strict";
import { newKit, type Kit, type StepId, type ToolCall } from "./kit.ts";
import { sceneOf as sceneWith } from "./agent-scene.ts";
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
