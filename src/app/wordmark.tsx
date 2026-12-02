import Link from "next/link";
import { BRAND } from "@/lib/brand";

const SIZES = {
  md: { mark: "h-7 w-7", text: "text-[1.55rem]", gap: "gap-2.5" },
  lg: { mark: "h-8 w-8 sm:h-9 sm:w-9", text: "text-[1.75rem] sm:text-[2rem]", gap: "gap-2.5 sm:gap-3" },
};

export function Wordmark({ href = "/", size = "md" }: { href?: string; size?: keyof typeof SIZES }) {
  const s = SIZES[size];
  return (
    <Link href={href} className={`group inline-flex shrink-0 items-center rounded-[6px] text-sheet ${s.gap}`} aria-label={`${BRAND.name}, ana sayfa`}>
      <svg viewBox="0 0 22 22" fill="none" aria-hidden className={s.mark}>
        <rect x="2.5" y="4" width="10" height="14" rx="2" transform="rotate(-10 7.5 11)" stroke="currentColor" strokeWidth="1.6" />
        <rect
          x="9"
          y="3.5"
          width="10"
          height="14"
          rx="2"
          transform="rotate(8 14 10.5)"
          fill="currentColor"
          className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
        />
      </svg>
      <span className={`font-display leading-none font-bold tracking-[-0.025em] ${s.text}`}>{BRAND.name}</span>
    </Link>
  );
}
