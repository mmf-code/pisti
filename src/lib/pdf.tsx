import "server-only";
import path from "node:path";
import { Document, Font, Image, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { caseAnswers } from "./answers";
import { BRAND } from "./brand";
import type { Insight, Kit, Offer, ReasonCount, ReasonId, SourceTrail } from "./kit";
import { fmtTL } from "./market";
import { fetchPublicBytes } from "./safe-fetch";
import { usageLine, usageTotals } from "./usage";
import { couponPlan, fixesOf, marketView, raisePlan } from "./view";

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
let fontsReady = false;
function registerFonts() {
  if (fontsReady) return;
  Font.register({
    family: "Plex",
    fonts: [
      { src: path.join(FONT_DIR, "IBMPlexSans_400Regular.ttf"), fontWeight: 400 },
      { src: path.join(FONT_DIR, "IBMPlexSans_600SemiBold.ttf"), fontWeight: 600 },
    ],
  });
  Font.register({ family: "Bricolage", src: path.join(FONT_DIR, "BricolageGrotesque_700Bold.ttf"), fontWeight: 700 });
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

const C = {
  paper: "#f9faf7",
  ink: "#17201b",
  ink2: "#46524b",
  ink3: "#6a756e",
  rule: "#cdd4cd",
  marker: "#f4db4a",
  markerSoft: "#f8e98c",
  praise: "#2e6a4c",
  complaint: "#a4412e",
  question: "#2b5687",
};

const TONE: Record<ReasonId, { ink: string; tint: string; track: string }> = {
  ariza: { ink: "#a4412e", tint: "#f1e3de", track: "#e7c9c1" },
  iade: { ink: "#84406f", tint: "#ece3e6", track: "#dcc8d2" },
  beklenti: { ink: "#5a4c96", tint: "#e4e4ec", track: "#cccbdf" },
  olcu: { ink: "#2b5687", tint: "#dfe5ea", track: "#c1ceda" },
  kargo: { ink: "#2a6b72", tint: "#e0e8e6", track: "#c3d3d3" },
  fiyat: { ink: "#8a6200", tint: "#ebe7dc", track: "#dcd1bc" },
};

const s = StyleSheet.create({
  page: { fontFamily: "Plex", fontSize: 9.5, color: C.ink, paddingTop: 40, paddingBottom: 52, paddingHorizontal: 42, lineHeight: 1.45 },
  topbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", borderBottomWidth: 1, borderBottomColor: C.rule, paddingBottom: 8, marginBottom: 16 },
  brand: { fontFamily: "Bricolage", fontWeight: 700, fontSize: 16 },
  meta: { fontSize: 8.5, color: C.ink2 },
  h1: { fontFamily: "Bricolage", fontWeight: 700, fontSize: 17, lineHeight: 1.2 },
  h2: { fontFamily: "Bricolage", fontWeight: 700, fontSize: 13, marginBottom: 8 },
  h3: { fontWeight: 600, fontSize: 10.5, marginBottom: 4 },
  section: { marginTop: 18, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.ink },
  muted: { color: C.ink2 },
  small: { fontSize: 8, color: C.ink3 },
  link: { color: C.ink2, textDecoration: "underline" },
  row: { flexDirection: "row" },
  th: { fontSize: 8, color: C.ink2, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: C.ink },
  td: { paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: C.rule },
  quote: { backgroundColor: C.markerSoft, paddingHorizontal: 3, paddingVertical: 1.5, marginTop: 3, alignSelf: "flex-start" },
  footer: { position: "absolute", bottom: 24, left: 42, right: 42, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.ink3 },
});

type Img = { data: Buffer; format: "png" | "jpg" } | null;

async function loadImage(url: string | null | undefined): Promise<Img> {
  if (!url) return null;
  try {
    const buf = await fetchPublicBytes(url);
    if (!buf) return null;
    if (buf[0] === 0x89 && buf[1] === 0x50) return { data: buf, format: "png" };
    if (buf[0] === 0xff && buf[1] === 0xd8) return { data: buf, format: "jpg" };
    return null;
  } catch {
    return null;
  }
}

function Ruler({ offers, market }: { offers: Offer[]; market: NonNullable<Kit["market"]> }) {
  const { min, max, median, sourcePrice } = market;
  const span = max - min || max * 0.1;
  const lo = min - span * 0.06;
  const hi = max + span * 0.06;
  const W = 511;
  const x = (p: number) => Math.min(W, Math.max(0, ((p - lo) / (hi - lo)) * W));
  const stacks = new Map<number, number>();
  const dots = offers
    .filter((o) => o.price && !o.outlier && !o.isSource)
    .sort((a, b) => a.price! - b.price!)
    .map((o) => {
      const px = x(o.price!);
      const b = Math.round(px / 11);
      const level = stacks.get(b) ?? 0;
      stacks.set(b, level + 1);
      return { px, level };
    });
  const end = (px: number, w: number) => Math.min(W - w, Math.max(0, px - w / 2));
  return (
    <View style={{ height: 96, marginTop: 10, position: "relative" }}>
      {sourcePrice != null && (
        <>
          <View style={{ position: "absolute", top: 0, left: end(x(sourcePrice), 130), width: 130, backgroundColor: C.marker, borderRadius: 3, paddingVertical: 2 }}>
            <Text style={{ fontWeight: 600, fontSize: 8.5, textAlign: "center" }}>Sizin fiyatınız {fmtTL(sourcePrice)}</Text>
          </View>
          <View style={{ position: "absolute", top: 17, left: x(sourcePrice) - 0.75, width: 1.5, height: 46, backgroundColor: C.ink }} />
        </>
      )}
      {dots.map((d, i) => (
        <View
          key={i}
          style={{ position: "absolute", left: d.px - 3.5, top: 52 - d.level * 9, width: 7, height: 7, borderRadius: 3.5, borderWidth: 1.4, borderColor: C.ink, backgroundColor: C.paper }}
        />
      ))}
      <View style={{ position: "absolute", top: 62, left: 0, width: W, height: 1.5, backgroundColor: C.ink }} />
      {[
        { t: "En düşük", v: min, align: "left" as const },
        ...(Math.abs(x(median) - x(min)) > W * 0.16 && Math.abs(x(max) - x(median)) > W * 0.16
          ? [{ t: "Ortanca", v: median, align: "center" as const }]
          : []),
        { t: "En yüksek", v: max, align: "right" as const },
      ].map((m) => (
        <View key={m.t} style={{ position: "absolute", top: 66, left: end(x(m.v), 80), width: 80 }}>
          <Text style={{ fontSize: 7.5, color: C.ink2, textAlign: m.align }}>{m.t}</Text>
          <Text style={{ fontSize: 8.5, fontWeight: 600, textAlign: m.align }}>{fmtTL(m.v)}</Text>
        </View>
      ))}
    </View>
  );
}

const DO_TEXT: Record<string, Record<string, string>> = {
  add: { title: "Başlığa ekleyin", description: "Açıklamaya ekleyin", bullet: "Madde ekleyin", faq: "SSS'ye ekleyin" },
  rewrite: { title: "Başlığı değiştirin", description: "Açıklamayı değiştirin", bullet: "Maddeyi değiştirin", faq: "SSS'yi değiştirin" },
  answer: { title: "Başlıkta cevaplayın", description: "Açıklamada cevaplayın", bullet: "Maddede cevaplayın", faq: "SSS'de cevaplayın" },
};

function VoiceBlock({ title, color, items }: { title: string; color: string; items: Insight[] }) {
  return (
    <View style={{ marginTop: 10 }} wrap={false}>
      <View style={[s.row, { alignItems: "center", marginBottom: 4 }]}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color, marginRight: 5 }} />
        <Text style={{ fontWeight: 600, fontSize: 10.5 }}>{title}</Text>
      </View>
      {items.length === 0 && <Text style={s.muted}>Yeterli kanıt bulunamadı. Tahmin yazmak yerine boş bırakıldı.</Text>}
      {items.map((it, i) => (
        <View key={i} style={{ marginTop: 6, paddingLeft: 11 }}>
          <Text style={{ fontWeight: 600 }}>
            {it.title} <Text style={{ fontWeight: 400, color: C.ink3, fontSize: 8 }}>({it.mentions} metinde geçiyor, {it.evidence.length} alıntı doğrulandı)</Text>
          </Text>
          <Text style={s.muted}>{it.detail}</Text>
          {it.evidence.map((e, j) => (
            <View key={j} style={[s.row, { alignItems: "flex-end", flexWrap: "wrap" }]}>
              <Text style={s.quote}>“{e.quote}”</Text>
              <Link src={e.sourceUrl} style={[s.link, { fontSize: 7.5, marginLeft: 4, marginBottom: 1.5 }]}>
                {e.site}
              </Link>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const ROLE: Record<SourceTrail["role"], string> = { input: "Sizin sayfanız", search: "Arama", product: "Ürün sayfası", aggregator: "Fiyat karşılaştırma", qa: "Soru ve cevaplar", reviews: "Yorumlar" };

function shortUrl(u: string, max = 70) {
  try {
    const x = new URL(u);
    const p = x.hostname.replace(/^www\./, "") + x.pathname + x.search;
    return p.length > max ? `${p.slice(0, max - 1)}…` : p;
  } catch {
    return u;
  }
}

function KitDoc({ kit, kitUrl, productImg, sceneImg }: { kit: Kit; kitUrl: string; productImg: Img; sceneImg: Img }) {
  const p = kit.product;
  const m = kit.market;
  const v = kit.voice;
  const c = kit.copy;
  const offers = [...kit.offers].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  const answers = caseAnswers(kit, false);
  const view = marketView(kit);
  const coupon = view ? couponPlan(view) : null;
  const raise = view ? raisePlan(view) : null;
  const fixes = fixesOf(kit);
  const signals = kit.signals;
  const named = (r: ReasonCount) => r.count + (r.lowStar?.count ?? 0);
  const reasons = signals ? signals.reasons.filter((r) => named(r) > 0).sort((a, b) => named(b) - named(a)) : [];
  const quiet = signals ? signals.reasons.filter((r) => named(r) === 0) : [];
  const maxNamed = Math.max(1, ...reasons.map(named));
  const lowStarRead = signals?.reasons[0]?.lowStar?.of ?? 0;
  const date = new Date(kit.createdAt).toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Istanbul" });

  return (
    <Document title={`${p?.name ?? "Ürün"} satış kiti`} author={BRAND.name} language="tr">
      <Page size="A4" style={s.page}>
        <View style={s.topbar} fixed>
          <Text style={s.brand}>{BRAND.name}</Text>
          <Text style={s.meta}>Satış kiti, {date}</Text>
        </View>

        <View style={[s.row, { gap: 14 }]}>
          {productImg && (
            <View style={{ width: 78, height: 78, borderWidth: 0.5, borderColor: C.rule, borderRadius: 6, padding: 4, backgroundColor: "#fff" }}>
              <Image src={productImg} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={s.h1}>{p?.name ?? "Ürün tanınamadı"}</Text>
            {p && (
              <Text style={[s.muted, { marginTop: 4 }]}>
                {[p.brand, p.modelCode && `Model ${p.modelCode}`, p.rating != null && p.rating > 0 && `Puan ${String(p.rating).replace(".", ",")} / 5`, p.ratingCount && `${p.ratingCount.toLocaleString("tr-TR")} değerlendirme`]
                  .filter(Boolean)
                  .join("   ")}
              </Text>
            )}
            <Link src={kit.inputUrl} style={[s.link, { marginTop: 3, fontSize: 8 }]}>
              {shortUrl(kit.inputUrl)}
            </Link>
          </View>
        </View>

        <View style={{ marginTop: 14, borderWidth: 0.5, borderColor: C.rule, borderRadius: 6, backgroundColor: C.paper, paddingHorizontal: 10, paddingVertical: 8 }} wrap={false}>
          {answers.map((a, i) => (
            <View key={a.n} style={[s.row, { paddingVertical: 4, borderTopWidth: i ? 0.5 : 0, borderTopColor: C.rule }]}>
              <Text style={{ width: 18, fontFamily: "Bricolage", fontWeight: 700, fontSize: 14, lineHeight: 1.1 }}>{a.n}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 8, color: C.ink2 }}>{a.question}</Text>
                {a.state === "ready" ? (
                  a.rows.map((r) => (
                    <View key={r.label} style={[s.row, { marginTop: 1.5 }]}>
                      <Text style={{ width: 58, fontWeight: 600, color: C.ink2 }}>{r.label}</Text>
                      <Text style={{ flex: 1 }}>{r.text}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={[s.muted, { marginTop: 1.5 }]}>{a.note ?? "Bu soru için veri çıkmadı."}</Text>
                )}
              </View>
            </View>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.h2}>Pazar kartı</Text>
          {m ? (
            <>
              <Text style={{ fontSize: 10.5 }}>{m.summary}</Text>
              {(coupon || raise) && (
                <View style={{ marginTop: 6, borderWidth: 0.5, borderColor: C.ink, borderStyle: "dashed", borderRadius: 4, paddingHorizontal: 8, paddingVertical: 5 }}>
                  <Text>
                    <Text style={{ fontWeight: 600 }}>Pişti&apos;nin önerisi: </Text>
                    {coupon
                      ? `%${coupon.pct} kupon tanımlarsanız fiyatınız ${fmtTL(coupon.price)} olur, pazarın ortancasına (${fmtTL(coupon.median)}) iner. ${coupon.total} tekliften ${coupon.total - coupon.cheaper} tanesi sizden pahalı kalır.`
                      : `Fiyatınızı %${raise!.pct} artırırsanız ${fmtTL(raise!.price)} olur. ${raise!.total} tekliften ${raise!.cheaper} tanesi sizden ucuz kalır.`}
                  </Text>
                  <Text style={s.small}>Fiyat konumu hesabı. Satış verisi değil.</Text>
                </View>
              )}
              <Ruler offers={kit.offers} market={m} />
              <View style={{ marginTop: 6 }}>
                <View style={s.row}>
                  <Text style={[s.th, { width: "34%" }]}>Satıcı</Text>
                  <Text style={[s.th, { width: "28%" }]}>Nereden okundu</Text>
                  <Text style={[s.th, { width: "22%", textAlign: "right" }]}>Fiyat</Text>
                  <Text style={[s.th, { width: "16%", paddingLeft: 10 }]}>Stok</Text>
                </View>
                {offers.map((o, i) => (
                  <View key={i} style={s.row} wrap={false}>
                    <Text style={[s.td, { width: "34%", fontWeight: 600, color: o.outlier ? C.ink3 : C.ink }]}>
                      {o.site}
                      {o.isSource ? "  (sizin sayfanız)" : ""}
                    </Text>
                    <Text style={[s.td, { width: "28%", color: C.ink2 }]}>{o.isSource ? "Sizin sayfanız" : (o.seller ?? "Ürün sayfası")}</Text>
                    <Text style={[s.td, { width: "22%", textAlign: "right", fontWeight: 600, color: o.outlier ? C.ink3 : C.ink }]}>
                      {o.price ? fmtTL(o.price) : "okunamadı"}
                      {o.outlier ? " *" : ""}
                    </Text>
                    <Text style={[s.td, { width: "16%", paddingLeft: 10 }]}>{o.inStock === true ? "Var" : o.inStock === false ? "Yok" : "Bilinmiyor"}</Text>
                  </View>
                ))}
                {offers.some((o) => o.outlier) && <Text style={[s.small, { marginTop: 3 }]}>* Ortancadan çok uzak, hesaba katılmadı.</Text>}
              </View>
            </>
          ) : (
            <Text style={s.muted}>Diğer sitelerden fiyat okunamadı.</Text>
          )}
        </View>

        <View style={s.section} minPresenceAhead={120}>
          <Text style={s.h2}>Müşteri sesi</Text>
          {v ? (
            <>
              <Text style={s.muted}>{v.reviewCount} yorum okundu. Her madde müşterinin kendi cümlesine ve kaynağına bağlı.</Text>
              <VoiceBlock title="En çok övülenler" color={C.praise} items={v.praised} />
              <VoiceBlock title="En çok şikâyet edilenler" color={C.complaint} items={v.complaints} />
              <VoiceBlock title="Satın almadan önce sorulanlar" color={C.question} items={v.questions} />
            </>
          ) : (
            <Text style={s.muted}>Müşteri sesi analizi tamamlanamadı.</Text>
          )}
        </View>

        {signals && (
          <View style={s.section} wrap={false}>
            <Text style={s.h2}>İade ve şikâyet nedenleri</Text>
            <Text style={s.muted}>
              {lowStarRead ? `${signals.reviewCount} + ${lowStarRead} düşük puanlı` : signals.reviewCount} yorum nedenlere göre sayıldı. Satış verisi değil: sayılar yorumların kaçının bu nedeni andığını gösterir.
            </Text>
            {reasons.length === 0 && <Text style={{ marginTop: 6 }}>Yorumlarda iade ya da şikâyet nedeni öne çıkmadı.</Text>}
            <View style={[s.row, { flexWrap: "wrap", gap: 8, marginTop: 8 }]}>
              {reasons.map((r, i) => {
                const t = TONE[r.id] ?? TONE.ariza;
                const wide = i === 0 && reasons.length % 2 === 1;
                return (
                  <View key={r.id} style={{ width: wide ? 511 : 251.5, backgroundColor: t.tint, borderRadius: 6, paddingHorizontal: 9, paddingTop: 7, paddingBottom: 8 }}>
                    <View style={[s.row, { alignItems: "center" }]}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.ink, marginRight: 5 }} />
                      <Text style={{ fontWeight: 600, flex: 1 }}>{r.label}</Text>
                      <Text style={{ fontFamily: "Bricolage", fontWeight: 700, fontSize: 12 }}>{named(r)}</Text>
                    </View>
                    <View style={{ height: 2.5, borderRadius: 1.25, backgroundColor: t.track, marginTop: 4 }}>
                      <View style={{ width: `${(named(r) / maxNamed) * 100}%`, height: 2.5, borderRadius: 1.25, backgroundColor: t.ink }} />
                    </View>
                    {lowStarRead > 0 && (
                      <Text style={[s.small, { marginTop: 3, color: C.ink2 }]}>
                        {r.count} + {r.lowStar?.count ?? 0} düşük puanlı yorumda
                      </Text>
                    )}
                    {r.quotes.slice(0, wide ? 3 : 2).map((q, j) => (
                      <Text key={j} style={{ marginTop: 4, fontSize: 8.5 }}>
                        “{q.quote}”{" "}
                        <Link src={q.url} style={[s.link, { fontSize: 7.5 }]}>
                          {q.site}
                        </Link>
                      </Text>
                    ))}
                  </View>
                );
              })}
            </View>
            {reasons.length > 0 && quiet.length > 0 && (
              <Text style={[s.small, { marginTop: 6 }]}>Hiçbir yorumda geçmeyen: {quiet.map((r) => r.label).join(", ")}.</Text>
            )}
          </View>
        )}

        {fixes && fixes.items.length > 0 && (
          <View style={s.section} minPresenceAhead={120}>
            <Text style={s.h2}>Sayfanız için {fixes.items.length} değişiklik</Text>
            <Text style={s.muted}>
              {fixes.pageRead ? "Sayfanız okundu ve müşteri sesiyle karşılaştırıldı." : "Sayfanız okunamadı; öneriler yalnız müşteri sesinden çıktı."} Her satır kopyalanıp sayfaya yapıştırılabilir.
            </Text>
            {fixes.items.map((f, i) => (
              <View key={f.id} style={[s.row, { marginTop: 8 }]} wrap={false}>
                <Text style={{ width: 16, fontWeight: 600 }}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: 600 }}>
                    {f.topic} <Text style={{ fontWeight: 400, color: C.ink3, fontSize: 8 }}>({f.mentions} metinde geçiyor)</Text>
                  </Text>
                  {fixes.pageRead && <Text style={s.muted}>{f.onPage ? `Sayfanızda: “${f.onPage}”` : "Sayfanızda bulunamadı."}</Text>}
                  <Text style={{ marginTop: 2 }}>
                    <Text style={{ fontWeight: 600 }}>{DO_TEXT[f.action]?.[f.where] ?? "Ekleyin"}: </Text>
                    {f.where === "faq" && f.question ? `${f.question} ${f.text}` : f.text}
                  </Text>
                  {f.evidence[0] && (
                    <View style={[s.row, { alignItems: "flex-end", flexWrap: "wrap" }]}>
                      <Text style={s.quote}>“{f.evidence[0].quote}”</Text>
                      <Link src={f.evidence[0].sourceUrl} style={[s.link, { fontSize: 7.5, marginLeft: 4, marginBottom: 1.5 }]}>
                        {f.evidence[0].site}
                      </Link>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={s.section} wrap={false}>
          <Text style={s.h2}>Ürün sayfası metni</Text>
          {c ? (
            <View style={{ borderWidth: 0.5, borderColor: C.rule, borderRadius: 6, padding: 10, backgroundColor: C.paper }}>
              <Text style={{ fontWeight: 600, fontSize: 11.5 }}>{c.title}</Text>
              {c.shortDescription ? <Text style={{ marginTop: 5 }}>{c.shortDescription}</Text> : null}
              {c.bullets.map((b, i) => (
                <View key={i} style={[s.row, { marginTop: 3 }]}>
                  <Text style={{ width: 10, color: C.ink3 }}>–</Text>
                  <Text style={{ flex: 1 }}>{b}</Text>
                </View>
              ))}
              {c.faq.question ? (
                <View style={{ marginTop: 8, paddingTop: 6, borderTopWidth: 0.5, borderTopColor: C.rule }}>
                  <Text style={{ fontWeight: 600 }}>{c.faq.question}</Text>
                  <Text style={[s.muted, { marginTop: 2 }]}>{c.faq.answer}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <Text style={s.muted}>Sayfa metni üretilemedi.</Text>
          )}
        </View>

        <View style={s.section} wrap={false}>
          <Text style={s.h2}>Kullanım sahnesi ve video</Text>
          <View style={[s.row, { gap: 16 }]}>
            {sceneImg ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={sceneImg} style={{ width: 190, height: 238, objectFit: "cover", borderRadius: 6 }} />
            ) : (
              <Text style={s.muted}>Sahne görseli üretilemedi.</Text>
            )}
            <View style={{ flex: 1 }}>
              <Text>Görsel, ürünün gerçek fotoğrafından fal ile üretildi. Ürünün şekli, rengi ve yazıları korunacak şekilde istendi.</Text>
              {kit.scene?.evidence[0] ? (
                <>
                  <Text style={{ marginTop: 6 }}>Sahne müşteri yorumundan seçildi: {kit.scene.summary}.</Text>
                  <Link src={kit.scene.evidence[0].sourceUrl} style={[s.link, { marginTop: 2 }]}>
                    “{kit.scene.evidence[0].quote}”
                  </Link>
                </>
              ) : null}
              {kit.media.video.url ? (
                <>
                  <Text style={{ marginTop: 10, fontWeight: 600 }}>5 saniyelik video</Text>
                  <Link src={kit.media.video.url} style={[s.link, { marginTop: 2 }]}>
                    Videoyu aç
                  </Link>
                  <Text style={[s.small, { marginTop: 2 }]}>Video kit sayfasında da oynatılır.</Text>
                </>
              ) : (
                <Text style={[s.muted, { marginTop: 10 }]}>Video üretilemedi.</Text>
              )}
              <Text style={{ marginTop: 10, fontWeight: 600 }}>Canlı kit sayfası</Text>
              <Link src={kitUrl} style={[s.link, { marginTop: 2 }]}>
                {kitUrl}
              </Link>
            </View>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.h2}>Kaynak izi</Text>
          <Text style={[s.muted, { marginBottom: 2 }]}>Bu sayfaların hepsi kit hazırlanırken Scrape.do ile canlı çekildi.</Text>
          {kit.calls?.length ? <Text style={[s.muted, { marginBottom: 6 }]}>Araç kullanımı: {usageLine(usageTotals(kit.calls))}</Text> : <View style={{ marginBottom: 6 }} />}
          <View style={s.row}>
            <Text style={[s.th, { width: "20%" }]}>Ne için</Text>
            <Text style={[s.th, { width: "16%" }]}>Site</Text>
            <Text style={[s.th, { width: "46%" }]}>Sayfa</Text>
            <Text style={[s.th, { width: "18%", textAlign: "right" }]}>Sonuç</Text>
          </View>
          {kit.sources.map((x, i) => (
            <View key={i} style={s.row} wrap={false}>
              <Text style={[s.td, { width: "20%", color: C.ink2 }]}>{ROLE[x.role]}</Text>
              <Text style={[s.td, { width: "16%", fontWeight: 600 }]}>{x.site}</Text>
              <View style={[s.td, { width: "46%" }]}>
                <Link src={x.url} style={[s.link, { fontSize: 8 }]}>
                  {shortUrl(x.url, 54)}
                </Link>
              </View>
              <Text style={[s.td, { width: "18%", textAlign: "right", color: x.ok ? C.ink : C.complaint }]}>
                {x.ok ? "Okundu" : "Okunamadı"}, {(x.ms / 1000).toFixed(1).replace(".", ",")} sn
              </Text>
            </View>
          ))}
        </View>

        <View style={s.footer} fixed>
          <Text>{BRAND.name} satış kiti. Yorum sahiplerinin adı ve profili alınmaz.</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderKitPdf(kit: Kit, kitUrl: string): Promise<Buffer> {
  registerFonts();
  const [productImg, sceneImg] = await Promise.all([loadImage(kit.product?.imageUrl), loadImage(kit.media.image.url)]);
  return renderToBuffer(<KitDoc kit={kit} kitUrl={kitUrl} productImg={productImg} sceneImg={sceneImg} />);
}
