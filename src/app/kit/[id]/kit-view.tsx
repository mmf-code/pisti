"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import type { Insight, Kit, Offer, SourceTrail, Step, ToolCall } from "@/lib/kit";
import { fmtTL } from "@/lib/market";
import { usageTotals } from "@/lib/usage";

const POLL_MS = 1500;

function host(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
}

function secs(ms: number) {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} sn`;
}

function isLive(k: Kit) {
  return k.status === "running" || k.media.image.status === "running" || k.media.video.status === "running";
}

export function KitView({ initial }: { initial: Kit }) {
  const [kit, setKit] = useState(initial);
  const [now, setNow] = useState(() => Date.now());
  const live = isLive(kit);

  useEffect(() => {
    if (!live) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const res = await fetch(`/api/kits/${kit.id}`, { cache: "no-store" });
        if (res.ok && !stopped) setKit(await res.json());
      } catch {
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, POLL_MS);
    const clock = setInterval(() => setNow(Date.now()), 500);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(clock);
    };
  }, [live, kit.id]);

  const step = (id: Step["id"]) => kit.steps.find((s) => s.id === id)!;
  const ended = kit.steps.map((s) => s.endedAt ?? 0);
  const totalMs = live ? now - kit.createdAt : Math.max(...ended, kit.updatedAt) - kit.createdAt;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-20 sm:px-8">
      <header className="flex h-16 items-center justify-between border-b border-rule">
        <Link href="/" className="font-display text-[1.6rem] font-bold tracking-tight">
          {BRAND.name}
        </Link>
        <Link href="/" className="btn btn-line">
          Yeni kit
        </Link>
      </header>

      <ProductHead kit={kit} live={live} totalMs={totalMs} />
      <StepStrip steps={kit.steps} now={now} />
      <CallLog kit={kit} live={live} />

      <Section title="Pazar kartı" meta={kit.market ? `${kit.market.siteCount} siteden canlı okundu` : undefined}>
        <MarketCard kit={kit} step={step("sources")} />
      </Section>

      <Section
        title="Müşteri sesi"
        meta={kit.voice ? `${kit.voice.reviewCount} yorum okundu, her madde müşterinin kendi cümlesine bağlı` : undefined}
      >
        <Voice kit={kit} step={step("analysis")} />
      </Section>

      <div className="grid gap-x-14 lg:grid-cols-2">
        <Section title="Ürün sayfası metni">
          <CopyBlock kit={kit} step={step("copy")} />
        </Section>
        <Section title="Kullanım sahnesi ve video">
          <Media kit={kit} imageStep={step("image")} videoStep={step("video")} />
        </Section>
      </div>

      <Section title="Kaynak izi" meta={`Kit ${new Date(kit.createdAt).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })} tarihinde hazırlandı`}>
        <Trail sources={kit.sources} />
        {kit.errors.length > 0 && (
          <div className="mt-6 rounded-[10px] border border-rule bg-sheet p-4">
            <p className="font-semibold">Tamamlanamayan adımlar</p>
            <ul className="mt-2 space-y-1 text-sm text-ink-2">
              {kit.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          </div>
        )}
      </Section>
    </div>
  );
}

function ProductHead({ kit, live, totalMs }: { kit: Kit; live: boolean; totalMs: number }) {
  const p = kit.product;
  const [copied, setCopied] = useState(false);
  const pdfReady = kit.status !== "running" && Boolean(p);

  return (
    <section className="grid gap-6 border-b border-rule py-8 sm:grid-cols-[148px_minmax(0,1fr)] sm:gap-8">
      <div className="aspect-square w-[120px] overflow-hidden rounded-[12px] border border-rule bg-sheet sm:w-[148px]">
        {p?.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.imageUrl} alt={p.name} referrerPolicy="no-referrer" className="h-full w-full object-contain p-2" />
        ) : (
          <div className="h-full w-full animate-pulse bg-rule/40" aria-hidden />
        )}
      </div>
      <div className="min-w-0">
        <h1 className="font-display text-[clamp(1.6rem,3.2vw,2.5rem)] font-bold max-w-[30ch]">
          {p ? p.name : `${host(kit.inputUrl)} sayfası okunuyor`}
        </h1>
        {p && (
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[0.95rem] text-ink-2">
            {p.brand && (
              <div>
                <dt className="sr-only">Marka</dt>
                <dd>{p.brand}</dd>
              </div>
            )}
            {p.modelCode && (
              <div>
                <dt className="inline">Model </dt>
                <dd className="inline num">{p.modelCode}</dd>
              </div>
            )}
            {p.rating != null && p.rating > 0 && (
              <div>
                <dt className="inline">Puan </dt>
                <dd className="inline num">
                  {String(p.rating).replace(".", ",")} / 5{p.ratingCount ? `, ${p.ratingCount.toLocaleString("tr-TR")} değerlendirme` : ""}
                </dd>
              </div>
            )}
            <div>
              <dt className="inline">Sizin sayfanız </dt>
              <dd className="inline">
                <a href={kit.inputUrl} target="_blank" rel="noreferrer" className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
                  {p.sourceSite}
                </a>
              </dd>
            </div>
          </dl>
        )}
        {p?.fromLink && (
          <p className="mt-3 max-w-[64ch] text-[0.92rem] text-ink-2">
            Bu mağazanın sayfası yalnızca tarayıcıda yükleniyor, fiyatı okunamadı. Ürün linkten tanındı; bilgi, fotoğraf ve yorumlar eşleşen sitelerden alındı.
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={pdfReady ? `/api/kits/${kit.id}/pdf` : undefined}
            aria-disabled={!pdfReady}
            className="btn btn-ink"
            onClick={(e) => {
              if (!pdfReady) e.preventDefault();
            }}
          >
            PDF indir
          </a>
          <button
            type="button"
            className="btn btn-line"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Link kopyalandı" : "Kit linkini kopyala"}
          </button>
          <p className="num text-sm text-ink-2" aria-live="polite">
            {live ? `Hazırlanıyor, ${secs(totalMs)}` : kit.status === "failed" ? "Kit tamamlanamadı" : `${secs(totalMs)} içinde hazırlandı`}
          </p>
        </div>
      </div>
    </section>
  );
}

function StatusGlyph({ status }: { status: Step["status"] }) {
  const base = "relative inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full";
  if (status === "done")
    return (
      <span className={`${base} bg-ink text-sheet`} aria-hidden>
        <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 6.2 5 8.5l4.5-5" />
        </svg>
      </span>
    );
  if (status === "running") return <span className={`${base} pulse border-2 border-ink`} aria-hidden />;
  if (status === "failed")
    return (
      <span className={`${base} bg-complaint text-sheet`} aria-hidden>
        <svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 3l6 6M9 3l-6 6" />
        </svg>
      </span>
    );
  if (status === "skipped") return <span className={`${base} border border-rule-strong`} aria-hidden><span className="h-[2px] w-2 bg-rule-strong" /></span>;
  return <span className={`${base} border border-rule-strong`} aria-hidden />;
}

const STATUS_TEXT: Record<Step["status"], string> = {
  pending: "sırada",
  running: "çalışıyor",
  done: "bitti",
  failed: "olmadı",
  skipped: "atlandı",
};

function StepStrip({ steps, now }: { steps: Step[]; now: number }) {
  return (
    <section aria-label="Adımlar" className="border-b border-rule py-6">
      <ol className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4 lg:grid-cols-7">
        {steps.map((s, i) => {
          const ms = s.startedAt ? (s.endedAt ?? now) - s.startedAt : null;
          return (
            <li key={s.id} className="min-w-0">
              <div className="flex items-center gap-2">
                <StatusGlyph status={s.status} />
                <span className="num text-sm text-ink-3">{i + 1}</span>
                <span className="sr-only">{STATUS_TEXT[s.status]}</span>
              </div>
              <p className={`mt-2 text-[0.93rem] font-medium leading-snug ${s.status === "pending" ? "text-ink-3" : ""}`}>{s.label}</p>
              <p className="mt-0.5 text-[0.8rem] text-ink-2">{s.sponsor}</p>
              <p className={`num mt-0.5 text-[0.8rem] ${s.status === "failed" ? "text-complaint" : "text-ink-3"}`}>
                {s.status === "failed" ? s.note : ms != null ? secs(ms) : ""}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Section({ title, meta, children }: { title: string; meta?: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-rule py-10">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-[1.7rem] font-semibold">{title}</h2>
        {meta && <p className="text-sm text-ink-2">{meta}</p>}
      </div>
      {children}
    </section>
  );
}

function Waiting({ step, text }: { step: Step; text: string }) {
  if (step.status === "failed" || step.status === "skipped")
    return (
      <p className="max-w-[60ch] text-ink-2">
        Bu bölüm üretilemedi{step.note ? `: ${step.note}` : "."}
      </p>
    );
  return (
    <div className="flex items-center gap-3 text-ink-2">
      <StatusGlyph status={step.status === "running" ? "running" : "pending"} />
      <p>{text}</p>
    </div>
  );
}

const startedAt = (c: ToolCall) => c.at - (c.ms ?? 0);

function CallLog({ kit, live }: { kit: Kit; live: boolean }) {
  const calls = [...(kit.calls ?? [])].sort((a, b) => startedAt(a) - startedAt(b));
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const t = usageTotals(calls);
  const stepLabel = (id?: Step["id"]) => kit.steps.find((x) => x.id === id)?.label ?? "";

  useEffect(() => {
    const el = box.current;
    if (!el || !live) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) el.scrollTop = el.scrollHeight;
  }, [calls.length, live]);

  return (
    <section aria-labelledby="calls-title" className="border-b border-rule py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="calls-title" className="font-display text-[1.25rem] font-semibold">
          Araç çağrıları
        </h2>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm text-ink-2">
          <span className="num"><strong className="font-semibold text-ink">Scrape.do</strong> {t.scrapes} istek, {t.credits} kredi</span>
          <span className="num"><strong className="font-semibold text-ink">Wiro</strong> {t.wiroCalls} çağrı, {t.tokens.toLocaleString("tr-TR")} token</span>
          <span className="num"><strong className="font-semibold text-ink">fal</strong> {t.falJobs} iş</span>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="calls-list" className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
            {open ? "Gizle" : "Göster"}
          </button>
        </div>
      </div>
      {open && (
        <div id="calls-list" ref={box} className="mt-4 max-h-[340px] overflow-auto rounded-[10px] border border-rule bg-sheet">
          {calls.length === 0 ? (
            <p className="p-4 text-sm text-ink-2">{live ? "İlk çağrı bekleniyor." : "Bu kit için çağrı kaydı yok."}</p>
          ) : (
            <table className="w-full min-w-[720px] border-collapse text-left text-[0.86rem]">
              <caption className="sr-only">Kit hazırlanırken yapılan araç çağrıları, sırasıyla</caption>
              <thead className="sticky top-0 bg-sheet">
                <tr className="border-b border-rule text-[0.78rem] text-ink-2">
                  <th scope="col" className="py-2 pr-3 pl-4 font-medium">An</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Araç</th>
                  <th scope="col" className="py-2 pr-3 font-medium">İş</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Adım</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Süre</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Ayrıntı</th>
                </tr>
              </thead>
              <tbody>
                {calls.map((c, i) => (
                  <CallRow key={i} c={c} start={kit.createdAt} step={stepLabel(c.step)} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}

function CallRow({ c, start, step }: { c: ToolCall; start: number; step: string }) {
  return (
    <tr className={`border-b border-rule/70 align-top last:border-b-0 ${c.ok ? "" : "text-complaint"}`}>
      <td className="num py-1.5 pr-3 pl-4 text-ink-3">+{secs(startedAt(c) - start)}</td>
      <td className="py-1.5 pr-3 font-semibold">{c.tool}</td>
      <td className="max-w-[360px] py-1.5 pr-3">
        <span>{c.what}</span>
        <span className={`block truncate ${c.ok ? "text-ink-2" : ""}`} title={c.target}>{c.target}</span>
      </td>
      <td className="py-1.5 pr-3 text-ink-2">{step}</td>
      <td className="num py-1.5 pr-3 text-right">{c.ms != null ? secs(c.ms) : ""}</td>
      <td className={`num py-1.5 pr-4 ${c.ok ? "text-ink-2" : ""}`}>{c.meta}</td>
    </tr>
  );
}

function MarketCard({ kit, step }: { kit: Kit; step: Step }) {
  const m = kit.market;
  if (!m) return <Waiting step={step} text="Aynı ürün diğer sitelerde aranıyor, fiyatlar okunuyor." />;
  const offers = [...kit.offers].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  return (
    <div className="arrive">
      <p className="max-w-[62ch] text-[1.2rem] leading-relaxed">{m.summary}</p>
      <PriceRuler offers={kit.offers} market={m} />
      <OfferTable offers={offers} />
    </div>
  );
}

function PriceRuler({ offers, market }: { offers: Offer[]; market: NonNullable<Kit["market"]> }) {
  const { min, max, median, sourcePrice } = market;
  const span = max - min || max * 0.1;
  const lo = min - span * 0.06;
  const hi = max + span * 0.06;
  const pos = (p: number) => Math.min(100, Math.max(0, ((p - lo) / (hi - lo)) * 100));

  const kept = offers.filter((o) => o.price && !o.outlier && !o.isSource).sort((a, b) => a.price! - b.price!);
  const stacks = new Map<number, number>();
  const dots = kept.map((o) => {
    const x = pos(o.price!);
    const bucket = Math.round(x / 2.2);
    const level = stacks.get(bucket) ?? 0;
    stacks.set(bucket, level + 1);
    return { o, x, level };
  });

  const labelShift = (x: number) => (x < 12 ? "translate-x-0 text-left" : x > 88 ? "-translate-x-full text-right" : "-translate-x-1/2 text-center");
  const marks = [
    { key: "min", x: pos(min), title: "En düşük", value: min },
    { key: "median", x: pos(median), title: "Ortanca", value: median },
    { key: "max", x: pos(max), title: "En yüksek", value: max },
  ];
  const showMedian = Math.abs(marks[1].x - marks[0].x) > 16 && Math.abs(marks[2].x - marks[1].x) > 16;

  return (
    <figure className="mt-8">
      <div className="relative h-[178px] select-none" role="img" aria-label={`Fiyat cetveli: ${fmtTL(min)} ile ${fmtTL(max)} arası, ortanca ${fmtTL(median)}${sourcePrice ? `, sizin fiyatınız ${fmtTL(sourcePrice)}` : ""}`}>
        {sourcePrice != null && (
          <div className="absolute top-0 bottom-[54px]" style={{ left: `${pos(sourcePrice)}%` }}>
            <div className={`absolute top-0 whitespace-nowrap rounded-[6px] bg-marker px-2.5 py-1 text-[0.95rem] font-semibold text-ink ${labelShift(pos(sourcePrice))}`}>
              Sizin fiyatınız <span className="num">{fmtTL(sourcePrice)}</span>
            </div>
            <div className="absolute top-[30px] bottom-0 w-[2px] -translate-x-1/2 bg-ink" />
          </div>
        )}

        {dots.map(({ o, x, level }, i) => (
          <span
            key={i}
            title={`${o.site}: ${fmtTL(o.price!)}`}
            className="absolute h-[11px] w-[11px] -translate-x-1/2 rounded-full border-2 border-ink bg-sheet"
            style={{ left: `${x}%`, bottom: `${60 + level * 14}px` }}
          />
        ))}

        <div className="absolute right-0 bottom-[52px] left-0 h-[2px] bg-ink" />
        <div className="ruler-line absolute right-0 bottom-[44px] left-0 h-[8px]" />

        {marks.map((mk) =>
          mk.key === "median" && !showMedian ? null : (
            <div key={mk.key} className="absolute bottom-0" style={{ left: `${mk.x}%` }}>
              <div className={`absolute bottom-[44px] h-[14px] w-px -translate-x-1/2 ${mk.key === "median" ? "bg-ink-2" : "bg-ink"}`} />
              <div className={`absolute bottom-0 whitespace-nowrap ${labelShift(mk.x)}`}>
                <div className="text-[0.78rem] text-ink-2">{mk.title}</div>
                <div className="num text-[0.95rem] font-semibold">{fmtTL(mk.value)}</div>
              </div>
            </div>
          ),
        )}
      </div>
      <figcaption className="mt-3 text-sm text-ink-2">
        Her daire bir satıcının teklifi. Üst üste olanlar aynı fiyat bandında.
        {showMedian ? "" : ` Ortanca ${fmtTL(median)}.`}
      </figcaption>
    </figure>
  );
}

function OfferTable({ offers }: { offers: Offer[] }) {
  return (
    <div className="mt-8 overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-[0.95rem]">
        <caption className="sr-only">Okunan teklifler, ucuzdan pahalıya</caption>
        <thead>
          <tr className="border-b border-ink text-sm text-ink-2">
            <th scope="col" className="py-2 pr-4 font-medium">Satıcı</th>
            <th scope="col" className="py-2 pr-4 font-medium">Nereden okundu</th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">Fiyat</th>
            <th scope="col" className="py-2 pr-4 font-medium">Stok</th>
            <th scope="col" className="py-2 font-medium"><span className="sr-only">Sayfa</span></th>
          </tr>
        </thead>
        <tbody>
          {offers.map((o, i) => (
            <tr key={i} className={`border-b border-rule ${o.outlier ? "text-ink-3" : ""}`}>
              <td className="py-2.5 pr-4">
                <span className="font-medium">{o.site}</span>
                {o.isSource && <span className="ml-2 rounded-[4px] bg-marker px-1.5 py-0.5 text-[0.75rem] font-semibold text-ink">sizin sayfanız</span>}
              </td>
              <td className="py-2.5 pr-4 text-ink-2">{o.isSource ? "Sizin sayfanız" : (o.seller ?? "Ürün sayfası")}</td>
              <td className="num py-2.5 pr-4 text-right font-semibold">
                {o.price ? fmtTL(o.price) : <span className="font-normal text-ink-3">okunamadı</span>}
                {o.outlier && <span className="block text-[0.75rem] font-normal">hesaba katılmadı</span>}
              </td>
              <td className="py-2.5 pr-4">{o.inStock === true ? "Var" : o.inStock === false ? "Yok" : <span className="text-ink-3">Bilinmiyor</span>}</td>
              <td className="py-2.5 text-right">
                <a href={o.url} target="_blank" rel="noreferrer" className="text-sm underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
                  Sayfayı aç<span className="sr-only">: {o.site}</span>
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const VOICE_COLUMNS = [
  { key: "praised", title: "En çok övülenler", color: "bg-praise" },
  { key: "complaints", title: "En çok şikâyet edilenler", color: "bg-complaint" },
  { key: "questions", title: "Satın almadan önce sorulanlar", color: "bg-question" },
] as const;

function Voice({ kit, step }: { kit: Kit; step: Step }) {
  const v = kit.voice;
  if (!v) return <Waiting step={step} text="Wiro yorumları ve soruları okuyor, her bulguya bir alıntı bağlıyor." />;
  return (
    <div className="arrive grid gap-10 lg:grid-cols-3 lg:gap-12">
      {VOICE_COLUMNS.map((c) => (
        <div key={c.key}>
          <h3 className="flex items-center gap-2.5 border-b border-ink pb-2 text-[1.15rem] font-semibold">
            <span className={`h-2.5 w-2.5 rounded-full ${c.color}`} aria-hidden />
            {c.title}
          </h3>
          {v[c.key].length ? (
            <ol className="mt-1">
              {v[c.key].map((it, i) => (
                <InsightItem key={i} it={it} />
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-ink-2">Yeterli kanıt bulunamadı. Tahmin yazmak yerine boş bırakıldı.</p>
          )}
        </div>
      ))}
    </div>
  );
}

function InsightItem({ it }: { it: Insight }) {
  return (
    <li className="border-b border-rule py-4 last:border-b-0">
      <p className="font-semibold">{it.title}</p>
      <p className="mt-1 text-[0.95rem] text-ink-2">{it.detail}</p>
      <p className="num mt-1 text-[0.8rem] text-ink-3">{it.mentions} metinde geçiyor, {it.evidence.length} alıntı sayfada doğrulandı</p>
      <ul className="mt-3 space-y-2.5">
        {it.evidence.map((e, i) => (
          <li key={i}>
            <blockquote className="text-[0.95rem] leading-relaxed">
              <span className="mark">“{e.quote}”</span>
            </blockquote>
            <a href={e.sourceUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-block text-[0.8rem] text-ink-2 underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
              {e.site} yorumu
            </a>
          </li>
        ))}
      </ul>
    </li>
  );
}

function CopyBlock({ kit, step }: { kit: Kit; step: Step }) {
  const c = kit.copy;
  const [copied, setCopied] = useState(false);
  if (!c) return <Waiting step={step} text="Wiro, müşteri sesine göre ürün sayfası metnini yazıyor." />;
  const plain = [c.title, c.shortDescription, c.bullets.map((b) => `- ${b}`).join("\n"), c.faq.question && `${c.faq.question}\n${c.faq.answer}`]
    .filter(Boolean)
    .join("\n\n");
  return (
    <div className="arrive">
      <div className="rounded-[12px] border border-rule bg-sheet p-5 sm:p-6">
        <p className="font-display text-[1.3rem] font-semibold leading-snug">{c.title}</p>
        {c.shortDescription && <p className="mt-3 text-[0.98rem]">{c.shortDescription}</p>}
        <ul className="mt-4 space-y-1.5 text-[0.95rem]">
          {c.bullets.map((b, i) => (
            <li key={i} className="grid grid-cols-[1rem_1fr]">
              <span aria-hidden className="text-ink-3">–</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
        {c.faq.question && (
          <div className="mt-5 border-t border-rule pt-4">
            <p className="font-semibold">{c.faq.question}</p>
            <p className="mt-1 text-[0.95rem] text-ink-2">{c.faq.answer}</p>
          </div>
        )}
      </div>
      <button
        type="button"
        className="btn btn-line mt-4"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(plain);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          } catch {
            setCopied(false);
          }
        }}
      >
        {copied ? "Metin kopyalandı" : "Metni kopyala"}
      </button>
    </div>
  );
}

function modelName(m?: string) {
  if (!m) return "";
  return m.replace(/^fal-ai\//, "").replace(/\/(image-to-video|edit)$/, "");
}

function Media({ kit, imageStep, videoStep }: { kit: Kit; imageStep: Step; videoStep: Step }) {
  const img = kit.media.image;
  const vid = kit.media.video;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <figure>
        {img.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.url} alt={`${kit.product?.name ?? "Ürün"} kullanım sahnesi`} className="arrive aspect-[4/5] w-full rounded-[12px] border border-rule bg-sheet object-cover" />
        ) : (
          <MediaPlaceholder step={imageStep} text="Görsel üretiliyor, genelde 15 saniye sürer." />
        )}
        <figcaption className="mt-2 text-[0.8rem] text-ink-2">
          Gerçek ürün fotoğrafından üretildi{img.model ? `, fal ${modelName(img.model)}` : ""}.
          {kit.scene?.evidence[0] && (
            <span className="mt-1 block">
              Sahne müşteri yorumundan seçildi: {kit.scene.summary}.{" "}
              <a href={kit.scene.evidence[0].sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
                “{kit.scene.evidence[0].quote}”
              </a>
            </span>
          )}
        </figcaption>
        {kit.product?.imageUrl && img.url && (
          <div className="mt-3 flex items-center gap-3">
            <img src={kit.product.imageUrl} alt="Orijinal ürün fotoğrafı" referrerPolicy="no-referrer" className="h-14 w-14 rounded-[8px] border border-rule bg-sheet object-contain p-1" />
            <p className="text-[0.8rem] text-ink-2">Orijinal fotoğraf, karşılaştırma için</p>
          </div>
        )}
      </figure>
      <figure>
        {vid.url ? (
          <video
            src={vid.url}
            poster={vid.posterUrl}
            controls
            muted
            loop
            playsInline
            autoPlay
            className="arrive aspect-[4/5] w-full rounded-[12px] border border-rule bg-ink object-cover"
          />
        ) : (
          <MediaPlaceholder step={videoStep} text="Video görselden üretiliyor, genelde 10 saniye sürer." />
        )}
        <figcaption className="mt-2 text-[0.8rem] text-ink-2">5 saniye{vid.model ? `, fal ${modelName(vid.model)}` : ""}.</figcaption>
      </figure>
    </div>
  );
}

function MediaPlaceholder({ step, text }: { step: Step; text: string }) {
  return (
    <div className="flex aspect-[4/5] w-full items-center justify-center rounded-[12px] border border-dashed border-rule-strong bg-sheet p-6 text-center">
      <Waiting step={step} text={text} />
    </div>
  );
}

const ROLE_TEXT: Record<SourceTrail["role"], string> = {
  input: "Sizin sayfanız",
  search: "Arama sayfası",
  product: "Ürün sayfası",
  aggregator: "Fiyat karşılaştırma",
  qa: "Soru ve cevaplar",
};

function Trail({ sources }: { sources: SourceTrail[] }) {
  if (!sources.length) return <p className="text-ink-2">Henüz sayfa çekilmedi.</p>;
  return (
    <div>
      <p className="mb-4 max-w-[70ch] text-ink-2">
        Bu sayfaların hepsi kit hazırlanırken Scrape.do ile canlı çekildi. Kayıtlı ya da örnek veri yok.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[0.92rem]">
          <thead>
            <tr className="border-b border-ink text-sm text-ink-2">
              <th scope="col" className="py-2 pr-4 font-medium">Ne için</th>
              <th scope="col" className="py-2 pr-4 font-medium">Site</th>
              <th scope="col" className="py-2 pr-4 font-medium">Sayfa</th>
              <th scope="col" className="py-2 pr-4 font-medium">Sonuç</th>
              <th scope="col" className="py-2 text-right font-medium">Süre</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s, i) => (
              <tr key={i} className="border-b border-rule align-top">
                <td className="py-2.5 pr-4 text-ink-2">{ROLE_TEXT[s.role]}</td>
                <td className="py-2.5 pr-4 font-medium">{s.site}</td>
                <td className="max-w-[360px] py-2.5 pr-4">
                  <a href={s.url} target="_blank" rel="noreferrer" className="block truncate underline decoration-rule-strong underline-offset-4 hover:decoration-ink">
                    {host(s.url)}
                    {(() => {
                      try {
                        const u = new URL(s.url);
                        return u.pathname + u.search;
                      } catch {
                        return "";
                      }
                    })()}
                  </a>
                </td>
                <td className={`py-2.5 pr-4 ${s.ok ? "" : "text-complaint"}`}>
                  {s.ok ? "Okundu" : "Okunamadı"}
                  {s.note ? <span className="text-ink-2">, {s.note}</span> : null}
                </td>
                <td className="num py-2.5 text-right text-ink-2">{secs(s.ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
