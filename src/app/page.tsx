import { BRAND } from "@/lib/brand";
import { exampleCards, heroPair } from "@/lib/examples";
import { heroHand } from "@/lib/hero";
import { ExampleKits } from "./example-kits";
import { LinkBar } from "./link-bar";
import { PistiPair } from "./pisti-pair";
import { Wordmark } from "./wordmark";

const STEPS = [
  {
    name: "Linkinizi verirsiniz",
    text: "Kendi sitenizdeki ürün sayfası ya da bir pazaryeri linki. Ürünün adını yazmanız da yeter.",
    who: "Siz",
  },
  {
    name: "Ajan pazarı tarar",
    text: "Wiro ajanı sayfanızı okur ve hangi sitelere bakacağına karar verir. Scrape.do o sitelerdeki teklifleri, yorumları ve soruları çeker.",
    who: "Wiro, Scrape.do",
  },
  {
    name: "Kitiniz hazır",
    text: "Wiro müşteri sesini çıkarır, sayfanız için değişiklikleri yazar. fal gerçek ürün fotoğrafınızdan kullanım sahnesi ve video üretir.",
    who: "Wiro, fal",
  },
];

const WHAT_YOU_SEE = [
  {
    name: "Pazardaki yeriniz",
    text: "Aynı ürünün pazaryerlerindeki her teklifi, fiyatı ve stoğu. Kaç teklifin sizden ucuz olduğu, ortancaya göre nerede durduğunuz.",
  },
  {
    name: "Müşteri sesi",
    text: "Kendi sitenizde olmayan yorumlar: pazaryerlerinde en çok övülen, şikâyet edilen ve sorulan konular. Her biri müşterinin kendi cümlesiyle.",
  },
  {
    name: "Sayfanız için içerik",
    text: "Sayfanızda eksik olanlar için hazır satırlar, başlık ve kısa açıklama. Ürününüzün gerçek fotoğrafından kullanım sahnesi ve 5 saniyelik video.",
  },
  {
    name: "Mutfak",
    text: "Hangi sayfanın ne zaman çekildiği, Wiro'nun hangi aracı çağırdığı, fal'ın ne ürettiği. Her adım süresiyle görünür.",
  },
];

export default function Home() {
  const examples = exampleCards();
  const pair = heroPair();
  const table = heroHand();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-ink text-sheet">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
          <Wordmark />
          <nav aria-label="Sayfa bölümleri" className="flex items-center gap-5 text-sm">
            <a href="#hazir-kitler" className="hidden text-[#d7ddd8] hover:text-sheet sm:inline">
              Hazır kitler
            </a>
            <a href="#nasil-calisir" className="hidden text-[#d7ddd8] hover:text-sheet sm:inline">
              Nasıl çalışır
            </a>
            <span className="text-[#b8c2bb]">{BRAND.team} ekibinden</span>
          </nav>
        </div>
      </header>

      <main className="flex-1 overflow-x-clip">
        <section id="tara" className="mx-auto grid max-w-[1240px] scroll-mt-4 items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-14 lg:pt-20 lg:pb-24">
          <div className="min-w-0">
            <p className="mb-4 text-[0.95rem] font-semibold text-ink-2">Kendi sitesinden satan markalar için</p>
            <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.035em]">
              Ürününüz pazaryerinde <br className="hidden sm:block" />
              kiminle pişti?
            </h1>
            <p className="mt-5 max-w-[46ch] text-[1.15rem] text-ink-2">
              Kendi sitenizdeki ürün linkini verin. Aynı ürünü kim kaça satıyor, müşteriler ne diyor, sayfanıza ne yazmalı: bir dakikada görün.
            </p>
            <div className="mt-9 max-w-[640px]">
              <LinkBar variant="hero" />
            </div>
          </div>
          {pair && <PistiPair pair={pair} hand={table.hand} offers={table.offers} />}
        </section>

        <section id="hazir-kitler" aria-labelledby="kits-title" className="scroll-mt-4 border-t border-ink bg-sheet">
          <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="kits-title" className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-bold tracking-[-0.02em]">
                Hazır kitler
              </h2>
              <p className="max-w-[52ch] text-ink-2">
                2 Aralık&apos;ta gerçek linklerle çalıştırıldı. Tıklayınca beklemeden açılır, sayıların hepsi kaynağıyla.
              </p>
            </div>
            <div className="mt-8">
              <ExampleKits cards={examples} />
            </div>
          </div>
        </section>

        <section id="nasil-calisir" aria-labelledby="how-title" className="card-back scroll-mt-4 text-kitchen-ink">
          <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
            <h2 id="how-title" className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-bold tracking-[-0.02em] text-sheet">
              Nasıl çalışır
            </h2>
            <p className="mt-2 max-w-[56ch] text-kitchen-dim">Dengeli derinlikte bir kit yaklaşık bir buçuk dakikada çıkar. Her adımı kit ekranında canlı izlersiniz.</p>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((s, i) => (
                <li key={s.name} className="border-t border-kitchen-line pt-5">
                  <span className="num font-display text-[2.6rem] leading-none font-bold text-sheet">{i + 1}</span>
                  <h3 className="mt-4 text-[1.15rem] font-semibold text-sheet">{s.name}</h3>
                  <p className="mt-2 max-w-[40ch] text-[0.98rem] text-kitchen-ink">{s.text}</p>
                  <p className="mt-3 text-sm text-kitchen-dim">{s.who}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="see-title">
          <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
            <h2 id="see-title" className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-bold tracking-[-0.02em]">
              Tek ekranda gördükleriniz
            </h2>
            <dl className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {WHAT_YOU_SEE.map((p) => (
                <div key={p.name} className="border-t border-ink pt-4">
                  <dt className="text-[1.05rem] font-semibold">{p.name}</dt>
                  <dd className="mt-1.5 max-w-[38ch] text-[0.95rem] text-ink-2">{p.text}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-14 flex flex-col items-start gap-4 border-t border-rule pt-10 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-display text-[1.35rem] font-semibold">Sıra kendi ürününüzde.</p>
              <a href="#tara" className="btn btn-ink h-12 px-6">
                Linkinizi yapıştırın
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-1 px-4 py-6 text-sm text-ink-2 sm:flex-row sm:justify-between sm:px-6">
          <p>Yorum sahiplerinin adı ve profili alınmaz, saklanmaz. Sonuçlar 14 gün sonra silinir.</p>
          <p>
            {BRAND.name}, {BRAND.team} · Buildathon &apos;26
          </p>
        </div>
      </footer>
    </div>
  );
}
