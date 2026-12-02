import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HeroPreview } from "./hero-preview";

export const metadata: Metadata = { title: "Kart provası", robots: { index: false } };

export default function CardRehearsalPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:py-20">
      <p className="mb-10 rounded-[10px] border border-rule bg-sheet px-4 py-3 text-sm text-ink-2">
        Kart provası: ana sayfanın üst bölümü, yeni kartlarla. Bir link yapıştırın ya da örnek ürün seçin, sonra Pazarı tara&apos;ya basın.
      </p>
      <HeroPreview />
    </main>
  );
}
