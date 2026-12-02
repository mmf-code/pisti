"use client";

import { useRouter } from "next/navigation";
import { useCurtain } from "./curtain";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { DEFAULT_DEPTH, DEPTH_ORDER, DEPTHS, parseDepth, reviewsPerShop, type Depth } from "@/lib/depth";
import { SAMPLE_LINKS } from "@/lib/samples";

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

type Sample = (typeof SAMPLE_LINKS)[number];

const SAMPLES_SHOWN = 6;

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

export function LinkBar({
  variant,
  initial = "",
  onValueChange,
  beforeStart,
}: {
  variant: "hero" | "bar";
  initial?: string;
  onValueChange?: (value: string) => void;
  beforeStart?: (url: string) => Promise<boolean>;
}) {
  const router = useRouter();
  const curtain = useCurtain();
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<Sample[] | null>(null);
  const [active, setActive] = useState(-1);
  const [depth, setDepth] = useDepth();
  const [allSamples, setAllSamples] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputId = useId();
  const depthName = useId();
  const listId = useId();
  const hero = variant === "hero";

  useEffect(() => {
    if (!picks) return;
    const close = (e: PointerEvent) => {
      if (!formRef.current?.contains(e.target as Node)) setPicks(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [picks]);

  useEffect(() => {
    onValueChange?.(value);
  }, [value, onValueChange]);

  async function start(url: string) {
    setBusy(true);
    setError(null);
    setPicks(null);
    if (beforeStart && !(await beforeStart(url))) {
      setBusy(false);
      return;
    }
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
      await curtain.cover();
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
    setActive(-1);
    setPicks(ranked.slice(0, 5).map(([s]) => s));
  }

  function choose(s: Sample) {
    setValue(s.url);
    void start(s.url);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!picks) return;
    if (e.key === "Escape") return setPicks(null);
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
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            aria-label={hero ? undefined : "Ürün linki ya da adı"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-err` : undefined}
            aria-expanded={Boolean(picks)}
            aria-controls={picks ? listId : undefined}
            aria-autocomplete="list"
            role="combobox"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setPicks(null);
              setError(null);
            }}
            onKeyDown={onKey}
            placeholder={hero ? "https://www.markaniz.com/urun" : "Ürün linki ya da adı"}
            className={`min-w-0 ${hero ? "sm:flex-1" : "flex-1"} outline-none transition-colors ${field}`}
          />
          <button type="submit" className={button} disabled={busy || !value.trim()}>
            {busy ? "Başlatılıyor" : "Pazarı tara"}
          </button>
        </div>

        {picks && (
          <div
            id={listId}
            role="listbox"
            className="absolute right-0 left-0 z-30 mt-2 rounded-[12px] border border-rule bg-sheet p-1.5 text-ink shadow-[0_16px_40px_-16px_rgb(23_32_27/0.45)]"
          >
            <p className="px-2.5 pt-1.5 pb-1 text-[0.82rem] text-ink-2">
              {picks.length ? `"${value.trim()}" ile eşleşen örnek ürünler` : "Bu adla bir ürün bulunamadı. Ürünün linkini yapıştırın."}
            </p>
            {picks.map((s, i) => (
              <button
                key={s.url}
                type="button"
                role="option"
                aria-selected={i === active}
                onClick={() => choose(s)}
                className={`flex w-full items-baseline justify-between gap-3 rounded-[8px] px-2.5 py-2 text-left ${i === active ? "bg-paper" : "hover:bg-paper"}`}
              >
                <span className="font-semibold">{s.label}</span>
                <span className="text-[0.82rem] text-ink-2">{s.site}</span>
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
          <p className="mb-3 text-sm text-ink-2">Canlı denemek için bir ürün seçin. İlk ikisi markanın kendi sitesi.</p>
          <ul className="flex flex-wrap gap-2">
            {(allSamples ? SAMPLE_LINKS : SAMPLE_LINKS.slice(0, SAMPLES_SHOWN)).map((s) => (
              <li key={s.url}>
                <button
                  type="button"
                  onClick={() => {
                    setValue(s.url);
                    setError(null);
                    setPicks(null);
                  }}
                  className="inline-flex min-h-[40px] items-baseline gap-1.5 rounded-full border border-rule bg-sheet px-3.5 py-2 text-sm transition-colors hover:border-ink-2"
                >
                  <span className="font-medium">{s.label}</span>
                  <span className="text-ink-2">{s.site}</span>
                </button>
              </li>
            ))}
            {!allSamples && SAMPLE_LINKS.length > SAMPLES_SHOWN && (
              <li>
                <button
                  type="button"
                  onClick={() => setAllSamples(true)}
                  className="inline-flex min-h-[40px] items-center rounded-full px-3.5 py-2 text-sm font-semibold underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  {SAMPLE_LINKS.length - SAMPLES_SHOWN} ürün daha
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
