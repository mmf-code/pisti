import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { heroPair } from "@/lib/examples";
import { PistiPair } from "@/app/pisti-pair";
import { PistiPlay } from "@/app/pisti-play";

export const metadata: Metadata = { title: "Kart provası", robots: { index: false } };

export default function CardRehearsalPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const pair = heroPair();
  if (!pair) notFound();
  return (
    <main className="mx-auto max-w-[1000px] px-5 py-12">
      <h1 className="font-display text-[1.9rem] font-bold">Kart provası</h1>
      <p className="mt-2 text-ink-2">Solda canlıdaki kartlar, sağda yeni taslak. Kartları sürükleyin, üstüne gelin, Pişti&apos;ye basın.</p>
      <div className="mt-10 grid gap-14 md:grid-cols-2">
        <section>
          <h2 className="mb-6 text-sm font-semibold text-ink-2">Canlıdaki</h2>
          <PistiPair pair={pair} />
        </section>
        <section>
          <h2 className="mb-6 text-sm font-semibold text-ink-2">Yeni taslak</h2>
          <PistiPlay pair={pair} />
        </section>
      </div>
    </main>
  );
}
