"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DEFAULT_DEPTH, DEPTH_ORDER, DEPTHS, parseDepth, reviewsPerShop, type Depth } from "@/lib/depth";
import { SAMPLE_LINKS } from "@/lib/samples";
import type { Suggestion } from "@/lib/suggest";

const DEPTH_KEY = "pisti-depth";
let depthMemory: Depth | null = null;
const depthListeners = new Set<() => void>();
const subscribeDepth = (cb: () => void) => {
  depthListeners.add(cb);
  return () => depthListeners.delete(cb);
};
const readDepth = (): Depth => {
  if (depthMemory !== null) return depthMemory;
  try {
    return parseDepth(localStorage.getItem(DEPTH_KEY));
  } catch {
    return DEFAULT_DEPTH;
  }
};

function useDepth(): [Depth, (d: Depth) => void] {
  const depth = useSyncExternalStore(subscribeDepth, readDepth, () => DEFAULT_DEPTH);
  const set = useCallback((d: Depth) => {
    depthMemory = d;
    try {
      localStorage.setItem(DEPTH_KEY, d);
    } catch {
    }
    depthListeners.forEach((l) => l());
  }, []);
  return [depth, set];
}

const DEPTH_HINT: Record<Depth, string> = {
  low: "En kısa sürede sonuç.",
  medium: "Süre ve yorum sayısı dengeli.",
  high: "En çok yorum, en uzun süre.",
};

type Pick = { url: string; label: string; sub: string; imageUrl?: string | null; sample?: boolean };

const tl = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} TL`;
const fromSuggestion = (s: Suggestion): Pick => ({
  url: s.url,
  label: s.name,
  sub: [s.price != null ? `en ucuz ${tl(s.price)}` : "", s.sellers ? `${s.sellers} satıcı` : ""].filter(Boolean).join(" · "),
  imageUrl: s.imageUrl,
});

const norm = (t: string) =>
  t
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/̇/g, "")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const grams = (t: string) => {
  const s = ` ${t} `;
  const g: string[] = [];
  for (let i = 0; i < s.length - 1; i++) g.push(s.slice(i, i + 2));
  return g;
};
function sim(a: string, b: string) {
  if (b.startsWith(a)) return 1;
  const A = grams(a);
  const pool = grams(b);
  let c = 0;
  for (const g of A) {
    const k = pool.indexOf(g);
    if (k > -1) {
      c++;
      pool.splice(k, 1);
    }
  }
  return (2 * c) / (A.length + grams(b).length);
}
function score(q: string, name: string) {
  const qt = norm(q).split(" ").filter(Boolean);
  const nt = norm(name).split(" ");
  if (!qt.length) return 0;
  return qt.reduce((s, t) => s + Math.max(...nt.map((n) => sim(t, n))), 0) / qt.length;
}
const looksLikeUrl = (q: string) => /^https?:\/\//i.test(q) || /\.(com|tr|net)(\/|$)/i.test(q);

export function LinkBar({ variant, initial = "" }: { variant: "hero" | "bar"; initial?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<{ q: string; items: Suggestion[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [depth, setDepth] = useDepth();
  const formRef = useRef<HTMLFormElement>(null);
  const inputId = useId();
  const depthName = useId();
  const listId = useId();
  const hero = variant === "hero";

  const query = value.trim();
  const byName = query.length >= 2 && !looksLikeUrl(query);

  const picks = useMemo<Pick[]>(() => {
    if (!byName) return [];
    const samples = SAMPLE_LINKS.map((s) => [s, score(query, s.label)] as const)
      .filter(([, sc]) => sc > 0.45)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([s]): Pick => ({ url: s.url, label: s.label, sub: s.site, sample: true }));
    return [...samples, ...(remote?.items ?? []).map(fromSuggestion)].slice(0, 8);
  }, [byName, query, remote]);

  useEffect(() => {
    if (!open || !byName) return;
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(query)}`, { signal: ctl.signal });
        const data = await res.json().catch(() => ({}));
        setRemote({ q: query, items: Array.isArray(data.items) ? data.items : [] });
      } catch {
      } finally {
        if (!ctl.signal.aborted) setLoading(false);
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [open, byName, query]);

  const listShown = open && byName;

  useEffect(() => {
    if (!listShown) return;
    const close = (e: PointerEvent) => {
      if (!formRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [listShown]);

  async function start(url: string) {
    setBusy(true);
    setError(null);
    setOpen(false);
    try {
      const res = await fetch("/api/kits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url, depth }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.id) {
        setError(data.error || "Tarama başlamadı. Linki kontrol edip yeniden deneyin.");
        setBusy(false);
        return;
      }
      router.push(`/kit/${data.id}`);
    } catch {
      setError("Sunucuya ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.");
      setBusy(false);
    }
  }

  function submit(e: { preventDefault: () => void }) {
    e.preventDefault();
    const q = value.trim();
    if (!q || busy) return;
    if (looksLikeUrl(q)) return void start(q.startsWith("http") ? q : `https://${q}`);
    const ranked = SAMPLE_LINKS.map((s) => [s, score(q, s.label)] as const)
      .filter(([, sc]) => sc > 0.45)
      .sort((a, b) => b[1] - a[1]);
    if (ranked.length && ranked[0][1] >= 0.9 && (!ranked[1] || ranked[0][1] - ranked[1][1] >= 0.15)) {
      setValue(ranked[0][0].url);
      return void start(ranked[0][0].url);
    }
    setOpen(true);
    setActive(picks.length ? 0 : -1);
  }

  function choose(p: Pick) {
    setValue(p.url);
    void start(p.url);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!listShown) return;
    if (e.key === "Escape") return setOpen(false);
    if (!picks.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + picks.length) % picks.length);
    }
    if (e.key === "Enter" && active > -1) {
      e.preventDefault();
      choose(picks[active]);
    }
  }

  const field = hero
    ? "h-14 rounded-[12px] border border-rule-strong bg-sheet px-4 text-[1.02rem] text-ink placeholder:text-ink-3 focus:border-ink"
    : "h-10 rounded-[9px] border border-[#3a4640] bg-[#222b26] px-3 text-[0.95rem] text-sheet placeholder:text-[#8f9b93] focus:border-[#7d8a82]";
  const button = hero ? "btn btn-ink h-14 px-6 text-[1rem]" : "btn h-10 min-h-0 bg-sheet px-4 text-ink hover:bg-white";

  return (
    <div className={hero ? "" : "min-w-0 flex-1"}>
      <form ref={formRef} onSubmit={submit} noValidate className="relative" role="search">
        {hero && (
          <label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-ink-2">
            Ürün linkiniz ya da ürünün adı
          </label>
        )}
        <div className={`flex gap-2 ${hero ? "flex-col sm:flex-row" : ""}`}>
          <input
            id={inputId}
            type="text"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            aria-label={hero ? undefined : "Ürün linki ya da adı"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-err` : undefined}
            aria-expanded={listShown}
            aria-controls={listShown ? listId : undefined}
            aria-activedescendant={listShown && active > -1 ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            role="combobox"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setOpen(true);
              setActive(-1);
              setError(null);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKey}
            placeholder={hero ? "Linki yapıştırın ya da ürün adını yazın" : "Ürün linki ya da adı"}
            className={`min-w-0 ${hero ? "sm:flex-1" : "flex-1"} outline-none transition-colors ${field}`}
          />
          <button type="submit" className={button} disabled={busy || !value.trim()}>
            {busy ? "Başlatılıyor" : "Pazarı tara"}
          </button>
        </div>

        {listShown && (
          <div
            id={listId}
            role="listbox"
            className="absolute right-0 left-0 z-30 mt-2 max-h-[min(26rem,60vh)] overflow-y-auto rounded-[12px] border border-rule bg-sheet p-1.5 text-ink shadow-[0_16px_40px_-16px_rgb(23_32_27/0.45)]"
          >
            <p className="px-2.5 pt-1.5 pb-1 text-[0.82rem] text-ink-2" aria-live="polite">
              {picks.length
                ? `"${query}" için bulunan ürünler`
                : loading || remote?.q !== query
                  ? "Ürünler aranıyor"
                  : "Bu adla bir ürün bulunamadı. Ürünün linkini yapıştırın."}
            </p>
            {picks.map((p, i) => (
              <button
                key={p.url}
                id={`${listId}-${i}`}
                type="button"
                role="option"
                aria-selected={i === active}
                onClick={() => choose(p)}
                className={`flex w-full items-center gap-3 rounded-[8px] px-2.5 py-2 text-left ${i === active ? "bg-paper" : "hover:bg-paper"}`}
              >
                {!p.sample && (
                  <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-rule bg-white">
                    {p.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element -- Akakçe's CDN, not in next.config images
                      <img src={p.imageUrl} alt="" loading="lazy" className="size-full object-contain" />
                    )}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.label}</span>
                  <span className="block truncate text-[0.82rem] text-ink-2">{p.sample ? `Örnek ürün · ${p.sub}` : p.sub}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {error && (
          <p id={`${inputId}-err`} role="alert" className={`mt-2 text-sm font-medium ${hero ? "text-complaint" : "text-[#f2a99b]"}`}>
            {error}
          </p>
        )}

        {hero && (
          <fieldset className="mt-4" disabled={busy}>
            <legend className="mb-2 text-sm font-semibold text-ink-2">Analiz derinliği</legend>
            <div className="inline-flex max-w-full rounded-[12px] border border-rule-strong bg-sheet p-1">
              {DEPTH_ORDER.map((d) => (
                <label
                  key={d}
                  className={`flex min-h-[40px] cursor-pointer items-center rounded-[9px] px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                    depth === d ? "bg-ink text-sheet" : "text-ink-2 hover:text-ink"
                  }`}
                >
                  <input type="radio" name={depthName} value={d} checked={depth === d} onChange={() => setDepth(d)} className="sr-only" />
                  {DEPTHS[d].label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-ink-2" aria-live="polite">
              {DEPTH_HINT[depth]} Mağaza başına en çok {reviewsPerShop(depth)} yorum okunur.
            </p>
          </fieldset>
        )}
      </form>

      {hero && (
        <div className="mt-7">
          <p className="mb-3 text-sm text-ink-2">Denemek için bir ürün seçin. İlk ikisi markanın kendi sitesi.</p>
          <ul className="flex flex-wrap gap-2">
            {SAMPLE_LINKS.map((s) => (
              <li key={s.url}>
                <button
                  type="button"
                  onClick={() => {
                    setValue(s.url);
                    setError(null);
                    setOpen(false);
                  }}
                  className="inline-flex min-h-[40px] items-baseline gap-1.5 rounded-full border border-rule bg-sheet px-3.5 py-2 text-sm transition-colors hover:border-ink-2"
                >
                  <span className="font-medium">{s.label}</span>
                  <span className="text-ink-2">{s.site}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
