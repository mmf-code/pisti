"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SAMPLE_LINKS } from "@/lib/samples";

export function UrlForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: { preventDefault: () => void }) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/kits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.id) {
        setError(data.error || "Kit başlatılamadı. Linki kontrol edip tekrar deneyin.");
        setBusy(false);
        return;
      }
      router.push(`/kit/${data.id}`);
    } catch {
      setError("Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.");
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={submit} noValidate>
        <label htmlFor="product-url" className="block text-sm font-semibold text-ink-2 mb-2">
          Ürün linki
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="product-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.trendyol.com/...-p-14262809"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "url-error" : "url-hint"}
            className="min-h-[52px] flex-1 rounded-[10px] border border-rule-strong bg-sheet px-4 text-[1rem] text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-ink"
          />
          <button type="submit" className="btn btn-ink min-h-[52px] px-6" disabled={busy || !url.trim()}>
            {busy ? "Başlatılıyor" : "Kiti hazırla"}
          </button>
        </div>
        {error ? (
          <p id="url-error" role="alert" className="mt-2 text-sm font-medium text-complaint">
            {error}
          </p>
        ) : (
          <p id="url-hint" className="mt-2 text-sm text-ink-2">
            Trendyol, Hepsiburada, Amazon, MediaMarkt ve diğer mağazaların ürün sayfaları çalışır.
          </p>
        )}
      </form>

      <div className="mt-8">
        <p className="text-sm font-semibold text-ink-2 mb-3">Ya da yarışma listesinden bir ürün seçin</p>
        <ul className="flex flex-wrap gap-2">
          {SAMPLE_LINKS.map((s) => (
            <li key={s.url}>
              <button
                type="button"
                onClick={() => {
                  setUrl(s.url);
                  setError(null);
                  document.getElementById("product-url")?.focus();
                }}
                className="group inline-flex min-h-[40px] items-baseline gap-1.5 rounded-full border border-rule bg-sheet px-3.5 py-2 text-sm text-ink transition-colors hover:border-ink-2"
              >
                <span className="font-medium">{s.label}</span>
                <span className="text-ink-3 group-hover:text-ink-2">{s.site}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
