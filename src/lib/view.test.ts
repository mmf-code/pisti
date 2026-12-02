import { test } from "node:test";
import assert from "node:assert/strict";
import type { Kit, Offer } from "./kit";
import { siteMeta } from "./site-logos.ts";
import { couponPlan, fixesOf, raisePlan, marketLanes, marketView, platformOf, priceScale, scanView, stepPhase, verdictOf } from "./view.ts";

const offer = (o: Partial<Offer>): Offer => ({
  site: "Trendyol",
  url: "https://www.trendyol.com/x-p-1",
  seller: null,
  price: null,
  inStock: true,
  isSource: false,
  ...o,
});

function kitWith(offers: Offer[], market: Kit["market"], calls: Kit["calls"] = []): Kit {
  return {
    id: "testkit01",
    createdAt: 0,
    updatedAt: 0,
    inputUrl: "https://www.arzum.com.tr/minio",
    status: "done",
    steps: [],
    offers,
    market,
    media: { image: { status: "pending" }, video: { status: "pending" } },
    sources: [],
    calls,
    errors: [],
  };
}

test("platformOf splits an Akakçe seller row into platform and seller", () => {
  assert.deepEqual(platformOf(offer({ site: "Trendyol/ABC STORE", seller: "Akakçe üzerinden" })), {
    platform: "Trendyol",
    seller: "ABC STORE",
  });
});

test("platformOf keeps a plain site and its seller", () => {
  assert.deepEqual(platformOf(offer({ site: "Amazon.com.tr", seller: null })), { platform: "Amazon.com.tr", seller: null });
});

test("siteMeta maps a marketplace display name to its logo", () => {
  assert.equal(siteMeta("Amazon Türkiye").logo, "/logos/amazon.com.tr.png");
  assert.equal(siteMeta("Pttavm").logo, "/logos/pttavm.com.png");
  assert.equal(siteMeta("www.hepsiburada.com").name, "Hepsiburada");
});

test("siteMeta falls back to a two-letter monogram for unknown shops", () => {
  const m = siteMeta("unknownshop.com");
  assert.equal(m.logo, null);
  assert.equal(m.mono, "Un");
});

test("marketView sorts rows by price and counts sellers cheaper than you", () => {
  const offers = [
    offer({ site: "Arzum", price: 3000, isSource: true }),
    offer({ site: "Hepsiburada/Teknosa", price: 2500 }),
    offer({ site: "Trendyol/ABC", price: 2800 }),
    offer({ site: "n11/X", price: 3200 }),
  ];
  const v = marketView(kitWith(offers, { min: 2500, max: 3200, median: 2900, sourcePrice: 3000, positionPct: 71, siteCount: 3, summary: "" }));
  assert.ok(v);
  assert.deepEqual(v.rows.map((r) => r.price), [2500, 2800, 3000, 3200]);
  assert.equal(v.rows[2].isSource, true);
  assert.equal(v.cheaperCount, 2);
  assert.deepEqual(v.cheapest, { platform: "Hepsiburada", price: 2500 });
  assert.equal(v.deltaPct, 3);
  assert.equal(v.rows[1].deltaPct, 12);
});

test("marketView ignores outliers when finding the cheapest seller", () => {
  const offers = [offer({ site: "Arzum", price: 3000, isSource: true }), offer({ site: "n11/Y", price: 900, outlier: true }), offer({ site: "Trendyol/Z", price: 2950 })];
  const v = marketView(kitWith(offers, { min: 2950, max: 3000, median: 2975, sourcePrice: 3000, positionPct: 100, siteCount: 2, summary: "" }));
  assert.deepEqual(v?.cheapest, { platform: "Trendyol", price: 2950 });
  assert.equal(v?.cheaperCount, 1);
});

test("marketView returns null when the kit has no market yet", () => {
  assert.equal(marketView(kitWith([], undefined)), null);
});

test("marketView reports no delta when your price was not read", () => {
  const v = marketView(kitWith([offer({ site: "Trendyol/A", price: 100 })], { min: 100, max: 100, median: 100, sourcePrice: null, positionPct: null, siteCount: 1, summary: "" }));
  assert.equal(v?.deltaPct, null);
  assert.equal(v?.cheaperCount, 0);
});

test("scanView lists searched hosts from Scrape.do calls and found platforms from offers", () => {
  const calls: Kit["calls"] = [
    { at: 1, tool: "Wiro", what: "plan", target: "google/gemini", ms: 1, ok: true },
    { at: 2, tool: "Scrape.do", what: "Sayfayı çek", target: "akakce.com/arama/?q=x", ms: 1, ok: true },
    { at: 3, tool: "Scrape.do", what: "Sayfayı çek", target: "www.trendyol.com/sr?q=x", ms: 1, ok: false },
    { at: 4, tool: "Scrape.do", what: "Sayfayı çek", target: "akakce.com/en-ucuz-x", ms: 1, ok: true },
  ];
  const v = scanView(kitWith([offer({ site: "Trendyol/A" }), offer({ site: "Hepsiburada/B" }), offer({ site: "Trendyol" })], undefined, calls));
  assert.deepEqual(v.searched, ["akakce.com", "trendyol.com"]);
  assert.deepEqual(v.found, ["Trendyol", "Hepsiburada"]);
});

test("marketView counts kept sellers at exactly your price as ties, not as cheaper", () => {
  const offers = [
    offer({ site: "Hepsiburada", price: 11499, isSource: true }),
    offer({ site: "Hepsiburada/Xiaomi Resmi", price: 11499 }),
    offer({ site: "n11/Y", price: 11499, outlier: true }),
    offer({ site: "Amazon Türkiye/XYZ", price: 11999 }),
  ];
  const v = marketView(kitWith(offers, { min: 11499, max: 11999, median: 11749, sourcePrice: 11499, positionPct: 0, siteCount: 2, summary: "" }));
  assert.equal(v?.cheaperCount, 0);
  assert.equal(v?.sameCount, 1);
});

const step = (status: Kit["steps"][number]["status"]): Kit["steps"][number] => ({ id: "sources", label: "Kaynakları tara", sponsor: "Wiro + Scrape.do", status });

test("stepPhase waits only while the kit is live and the step has not ended", () => {
  assert.equal(stepPhase(step("running"), true), "waiting");
  assert.equal(stepPhase(step("pending"), true), "waiting");
  assert.equal(stepPhase(step("done"), true), "done");
});

test("stepPhase treats a step the finished kit never ran as failed, not waiting", () => {
  assert.equal(stepPhase(step("pending"), false), "failed");
  assert.equal(stepPhase(step("running"), false), "failed");
  assert.equal(stepPhase(step("skipped"), false), "failed");
  assert.equal(stepPhase(step("failed"), true), "failed");
  assert.equal(stepPhase(undefined, false), "failed");
});

test("verdictOf says there is nothing to compare when only your price was read", () => {
  const v = marketView(kitWith([offer({ site: "Arzum", price: 3299, isSource: true }), offer({ site: "Trendyol/A", price: null })], { min: 3299, max: 3299, median: 3299, sourcePrice: 3299, positionPct: 0, siteCount: 1, summary: "" }));
  assert.equal(v?.keptCount, 0);
  assert.equal(verdictOf(v!), "alone");
});

test("verdictOf separates cheapest, tied, above and unread prices", () => {
  const base = { min: 100, max: 300, median: 200, positionPct: 0, siteCount: 2, summary: "" };
  const make = (you: number | null, others: number[]) =>
    marketView(kitWith([offer({ site: "Arzum", price: you, isSource: true }), ...others.map((p, i) => offer({ site: `Trendyol/S${i}`, price: p }))], { ...base, sourcePrice: you }))!;
  assert.equal(verdictOf(make(100, [200, 300])), "cheapest");
  assert.equal(verdictOf(make(100, [100, 300])), "tied");
  assert.equal(verdictOf(make(250, [100, 300])), "above");
  assert.equal(verdictOf(make(null, [100, 300])), "unread");
});

test("siteMeta keeps unrelated shops that only share a first word with a marketplace", () => {
  for (const [name, notKey] of [
    ["Dr. Kozmetik", "dr.com.tr"],
    ["Troy Bilişim", "troyestore.com"],
    ["Vatan Elektronik", "vatanbilgisayar.com"],
    ["Trendyol Go", "trendyol.com"],
  ] as const) {
    const m = siteMeta(name);
    assert.notEqual(m.key, notKey, name);
    assert.equal(m.name, name);
  }
});

test("siteMeta still maps hosts, registry names and pipeline aliases", () => {
  assert.equal(siteMeta("amazon.com.tr/s?k=x").key, "amazon.com.tr");
  assert.equal(siteMeta("Amazon.com.tr").key, "amazon.com.tr");
  assert.equal(siteMeta("Amazon Türkiye").key, "amazon.com.tr");
  assert.equal(siteMeta("D&R").key, "dr.com.tr");
  assert.equal(siteMeta("Pttavm").key, "pttavm.com");
});

test("fixesOf ignores a fixes value without an items list instead of crashing the screen", () => {
  const k = kitWith([], undefined) as Kit & { fixes?: unknown };
  assert.equal(fixesOf(k), undefined);
  k.fixes = { pageRead: true };
  assert.equal(fixesOf(k), undefined);
  k.fixes = { pageRead: true, items: [{ id: "F1", evidence: "x" }] };
  assert.equal(fixesOf(k), undefined);
  k.fixes = { pageRead: false, items: [] };
  assert.deepEqual(fixesOf(k), { pageRead: false, items: [] });
});

test("marketLanes groups sellers under their shop, cheapest shop first, your page last", () => {
  const offers = [
    offer({ site: "Arzum", price: 3299, isSource: true }),
    offer({ site: "Hepsiburada/OrnekHome", price: 1717 }),
    offer({ site: "Trendyol/ORNEKSTAR", price: 1699 }),
    offer({ site: "Trendyol/ORNEK TİCARET", price: 1750 }),
    offer({ site: "Teknosa", price: null }),
    offer({ site: "Amazon", price: 9999, outlier: true }),
  ];
  const v = marketView(kitWith(offers, { min: 1699, max: 3299, median: 1750, sourcePrice: 3299, positionPct: 100, siteCount: 3, summary: "" }))!;
  const lanes = marketLanes(v, (p) => siteMeta(p).key);
  assert.deepEqual(lanes.map((l) => [l.key, l.rows.length, l.min]), [["trendyol.com", 2, 1699], ["hepsiburada.com", 1, 1717], ["you", 1, 3299]]);
  assert.deepEqual(lanes[0].rows.map((r) => r.seller), ["ORNEKSTAR", "ORNEK TİCARET"]);
});

test("priceScale cuts the axis only when your price is far outside the others", () => {
  const far = priceScale([1700, 1750, 2030], 3299);
  assert.equal(far.broken, "high");
  assert.ok(far.at(1700) < far.at(1750) && far.at(1750) < far.at(2030) && far.at(2030) < far.at(3299));
  assert.ok(far.at(2030) <= 0.78 && far.at(3299) > 0.9);

  const low = priceScale([1700, 2030], 900);
  assert.equal(low.broken, "low");
  assert.ok(low.at(900) < 0.1 && low.at(1700) >= 0.22);

  const inside = priceScale([1700, 2030], 1800);
  assert.equal(inside.broken, null);
  assert.ok(inside.at(1700) < inside.at(1800) && inside.at(1800) < inside.at(2030));

  assert.equal(priceScale([500], null).at(500), 0.5);
  assert.equal(priceScale([], 500).at(500), 0.5);
});

test("couponPlan brings a price above the median down to it, and stays silent otherwise", () => {
  const make = (you: number | null, others: number[], median: number) =>
    marketView(kitWith([offer({ site: "Arzum", price: you, isSource: true }), ...others.map((p, i) => offer({ site: `Trendyol/S${i}`, price: p }))], { min: Math.min(...others), max: Math.max(...others, you ?? 0), median, sourcePrice: you, positionPct: 0, siteCount: 2, summary: "" }))!;
  const plan = couponPlan(make(3299, [1700, 1742, 1800, 2030], 1742))!;
  assert.equal(plan.pct, 48);
  assert.equal(plan.price, 1715.48);
  assert.ok(plan.price <= 1742);
  assert.deepEqual([plan.cheaper, plan.total], [1, 4]);
  assert.equal(couponPlan(make(1700, [1700, 1800], 1750)), null);
  assert.equal(couponPlan(make(null, [1700, 1800], 1750)), null);
});

test("raisePlan lifts a price below the median as far as it keeps its place, and stays silent otherwise", () => {
  const make = (you: number | null, others: number[], median: number) =>
    marketView(kitWith([offer({ site: "Tefal", price: you, isSource: true }), ...others.map((p, i) => offer({ site: `Trendyol/S${i}`, price: p }))], { min: Math.min(...others), max: Math.max(...others, you ?? 0), median, sourcePrice: you, positionPct: 0, siteCount: 2, summary: "" }))!;
  const plan = raisePlan(make(2080, [1889.1, 1979, 1980, 1999, 2399, 2839], 2619))!;
  assert.deepEqual([plan.pct, plan.price, plan.limit, plan.ceiling], [15, 2392, "next", 2399]);
  assert.ok(plan.price < 2399);
  assert.deepEqual([plan.cheaper, plan.total], [4, 6]);
  const up = raisePlan(make(1150, [2190], 1670))!;
  assert.deepEqual([up.pct, up.limit], [45, "median"]);
  assert.ok(up.price <= 1670);
  assert.equal(raisePlan(make(8890, [8899, 9900], 9400)), null);
  assert.equal(raisePlan(make(3299, [1700, 1800], 1750)), null);
  assert.equal(raisePlan(make(null, [1700, 1800], 1750)), null);
});
