import { BRAND } from "@/lib/brand";
import { exampleCards, heroPair } from "@/lib/examples";
import { heroOffers, marketPool } from "@/lib/hero";
import { ExampleKits } from "./example-kits";
import { Hero } from "./hero";
import { Wordmark } from "./wordmark";

const NAV = [
  { name: "Hazır kitler", href: "#hazir-kitler" },
  { name: "Nasıl çalışır", href: "#nasil-calisir" },
];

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
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 bg-ink text-sheet on-ink">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 sm:h-[72px] sm:gap-6 sm:px-6">
          <div className="flex items-center gap-5">
            <Wordmark size="lg" />
            <p className="hidden border-l border-[#3a4640] pl-5 text-[0.82rem] leading-[1.3] text-[#b8c2bb] lg:block">
              <span className="block text-[#d7ddd8]">{BRAND.team} ekibinden</span>
              Buildathon &apos;26
            </p>
          </div>
          <nav aria-label="Sayfa bölümleri" className="ml-auto flex items-center gap-7">
            <ul className="hidden items-center gap-7 text-[0.95rem] md:flex">
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="rounded-[4px] text-[#d7ddd8] transition-colors duration-150 hover:text-sheet">
                    {n.name}
                  </a>
                </li>
              ))}
            </ul>
            <a href="#tara" className="btn h-11 bg-sheet text-ink hover:bg-[#e4e9e3]">
              Linkinizi yapıştırın
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 overflow-x-clip">
        <section id="tara" className="mx-auto grid max-w-[1240px] scroll-mt-[88px] items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-14 lg:pt-20 lg:pb-24">
          <Hero pair={pair} pool={marketPool()} offers={heroOffers()} />
        </section>

        <section id="hazir-kitler" aria-labelledby="kits-title" className="scroll-mt-[88px] border-t border-ink bg-sheet">
          <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="kits-title" className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-bold tracking-[-0.02em]">
                Hazır kitler
              </h2>
              <p className="max-w-[52ch] text-ink-2">
                Gerçek linklerle çalıştırıldı. Tıklayınca hemen açılır.
              </p>
            </div>
            <div className="mt-8">
              <ExampleKits cards={examples} />
            </div>
          </div>
        </section>

        <section id="nasil-calisir" aria-labelledby="how-title" className="card-back scroll-mt-[88px] text-kitchen-ink">
          <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
            <h2 id="how-title" className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] font-bold tracking-[-0.02em] text-sheet">
              Nasıl çalışır
            </h2>
            <p className="mt-2 max-w-[56ch] text-kitchen-dim">Bir kit yaklaşık bir dakikada çıkar.</p>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((s, i) => (
                <li key={s.name} className="border-t border-kitchen-line pt-5">
                  <span className="num font-display text-[2.6rem] leading-none font-bold text-sheet">{i + 1}</span>
                  <h3 className="mt-4 text-[1.15rem] font-semibold text-sheet">{s.name}</h3>
                  <p className="mt-2 max-w-[40ch] text-[0.98rem] text-kitchen-ink">{s.text}</p>
                  <p className="mt-3 text-sm text-[#b8c2bb]">{s.who}</p>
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
