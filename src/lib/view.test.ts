import { test } from "node:test";
import assert from "node:assert/strict";
import type { Kit, Offer } from "./kit";
import { siteMeta } from "./site-logos.ts";
import { marketView, platformOf, scanView } from "./view.ts";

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
