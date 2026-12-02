import Link from "next/link";
import type { ExampleCard } from "@/lib/examples";

const tl = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} TL`;

export function ExampleKits({ cards }: { cards: ExampleCard[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <li key={c.id}>
          <Link
            href={`/kit/${c.id}`}
            className="playing-card group flex h-full flex-col overflow-hidden transition-transform duration-200 ease-[var(--ease-out)] hover:-translate-y-1 focus-visible:-translate-y-1"
          >
            <div className="relative aspect-[4/3] overflow-hidden border-b border-ink bg-paper">
              {c.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image} alt="" className="h-full w-full object-cover" />
              )}
              <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-[8px] border border-ink bg-sheet px-2 py-1 text-[0.78rem] font-semibold">
                {c.logo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.logo} alt="" className="h-3.5 w-3.5 object-contain" />
                )}
                {c.site}
                {c.sourcePrice != null && <span className="num text-ink-2">{tl(c.sourcePrice)}</span>}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <p className="text-sm text-ink-2">{c.brand}</p>
              <h3 className="mt-0.5 text-[1.12rem] font-semibold">{c.name}</h3>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <div>
                  <dt className="text-ink-2">Sizden ucuz</dt>
                  <dd className="num font-semibold">
                    {c.cheaper != null ? (
                      <>
                        {c.cheaper} <span className="font-normal text-ink-2">/ {c.offers} teklif</span>
                      </>
                    ) : (
                      <>
                        {c.offers} <span className="font-normal text-ink-2">teklif</span>
                      </>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-2">Ortanca</dt>
                  <dd className="num font-semibold">{c.median != null ? tl(c.median) : "yok"}</dd>
                </div>
                <div>
                  <dt className="text-ink-2">Okunan yorum</dt>
                  <dd className="num font-semibold">{c.reviews}</dd>
                </div>
                <div>
                  <dt className="text-ink-2">Medya</dt>
                  <dd className="font-semibold">{c.hasVideo ? "Görsel, video" : c.image ? "Görsel" : "yok"}</dd>
                </div>
              </dl>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold underline decoration-rule-strong underline-offset-4 group-hover:decoration-ink">
                Kiti aç
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
