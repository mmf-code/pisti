import { BRAND } from "@/lib/brand";
import { LinkBar } from "./link-bar";
import { PistiPair } from "./pisti-pair";
import { Wordmark } from "./wordmark";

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
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-ink text-sheet">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
          <Wordmark />
          <span className="text-sm text-[#b8c2bb]">{BRAND.team} ekibinden</span>
        </div>
      </header>

      <main className="flex-1 overflow-x-clip">
        <section className="mx-auto grid max-w-[1240px] items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20 lg:pt-20 lg:pb-24">
          <div className="min-w-0">
            <h1 className="font-display text-[clamp(2.3rem,4.6vw,3.7rem)] leading-[1.04] font-bold tracking-[-0.03em]">
              Ürününüz pazaryerinde <br className="hidden sm:block" />
              kiminle pişti?
            </h1>
            <p className="mt-5 max-w-[46ch] text-[1.12rem] text-ink-2">
              Kendi sitenizdeki ürün linkini verin. Aynı ürünü kim kaça satıyor, müşteriler ne diyor, sayfanıza ne yazmalı: bir dakikada görün.
            </p>
            <div className="mt-9 max-w-[640px]">
              <LinkBar variant="hero" />
            </div>
          </div>
          <PistiPair />
        </section>

        <section aria-labelledby="see-title" className="border-t border-ink">
          <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
            <h2 id="see-title" className="font-display text-[1.6rem] font-semibold">
              Tek ekranda gördükleriniz
            </h2>
            <dl className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
              {WHAT_YOU_SEE.map((p) => (
                <div key={p.name} className="border-t border-rule pt-4">
                  <dt className="font-semibold">{p.name}</dt>
                  <dd className="mt-1.5 max-w-[38ch] text-[0.95rem] text-ink-2">{p.text}</dd>
                </div>
              ))}
            </dl>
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
