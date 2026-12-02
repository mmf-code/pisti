import { BRAND } from "@/lib/brand";
import { STEP_DEFS } from "@/lib/kit";
import { UrlForm } from "./url-form";

const KIT_PARTS = [
  { name: "Pazar kartı", text: "Aynı ürünün pazaryerlerindeki fiyatı ve stoğu. Kaç satıcının sizden ucuz sattığı, ortancaya göre yeriniz." },
  { name: "Müşteri sesi", text: "Kendi sitenizde olmayan yorumlar: pazaryerlerinde en çok övülen ve şikâyet edilen üç konu, satın almadan önce sorulanlar. Her biri müşterinin kendi cümlesiyle." },
  { name: "Kaynak izi", text: "Hangi sayfanın ne zaman, kaç saniyede çekildiği. Her bulgu kaynağına tıklanabilir." },
  { name: "Ürün sayfası metni", text: "Kendi sayfanız için başlık, kısa açıklama ve en çok sorulan soruya cevap. Sadece ürünün gerçek özelliklerinden ve satıcı cevaplarından." },
  { name: "Kullanım sahnesi", text: "Ürünün gerçek fotoğrafından üretilmiş bir kullanım görseli." },
  { name: "5 saniyelik video", text: "Aynı sahneden kısa bir ürün videosu." },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-8">
      <header className="flex h-16 items-center justify-between border-b border-rule">
        <span className="font-display text-[1.6rem] font-bold tracking-tight">{BRAND.name}</span>
        <span className="hidden text-sm text-ink-2 sm:block">Kendi sitesinden satan markalar için</span>
      </header>

      <main>
        <section className="grid gap-10 pt-12 pb-16 sm:pt-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
          <div>
            <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold max-w-[16ch]">
              Ürün linkinizi verin, pazarda nerede durduğunuzu görün.
            </h1>
            <p className="mt-5 max-w-[52ch] text-[1.1rem] text-ink-2">
              Aynı ürünün pazaryerlerindeki fiyatını, stoğunu ve yorumlarını canlı toplar. Sayfanız için metni ve görseli hazırlar. Her bulgu kaynağına bağlıdır.
            </p>
            <div className="mt-9 max-w-[640px]">
              <UrlForm />
            </div>
          </div>

          <aside aria-labelledby="steps-title" className="lg:pt-3">
            <h2 id="steps-title" className="font-display text-lg font-semibold">
              Bir dakikada olanlar
            </h2>
            <ol className="mt-4 border-t border-rule">
              {STEP_DEFS.map((s, i) => (
                <li key={s.id} className="grid grid-cols-[2rem_1fr_auto] items-baseline gap-3 border-b border-rule py-3">
                  <span className="num text-sm text-ink-3">{i + 1}</span>
                  <span className="text-[0.97rem]">{s.label}</span>
                  <span className="text-sm text-ink-2">{s.sponsor}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm text-ink-2">
              Scrape.do sayfaları canlı çeker, Wiro okur ve yazar, fal görsel ile videoyu üretir.
            </p>
          </aside>
        </section>

        <section aria-labelledby="parts-title" className="border-t border-ink py-12">
          <h2 id="parts-title" className="font-display text-2xl font-semibold">
            Kitte ne var
          </h2>
          <dl className="mt-6 grid gap-x-12 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {KIT_PARTS.map((p) => (
              <div key={p.name}>
                <dt className="font-semibold">{p.name}</dt>
                <dd className="mt-1 max-w-[42ch] text-ink-2">{p.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className="border-t border-rule py-8 text-sm text-ink-2">
          <p className="max-w-[70ch]">{BRAND.oneLiner}</p>
          <p className="mt-2 max-w-[70ch]">
            Yorum sahiplerinin adı ve profili alınmaz, saklanmaz. Kitler 14 gün sonra silinir.
          </p>
        </footer>
      </main>
    </div>
  );
}
