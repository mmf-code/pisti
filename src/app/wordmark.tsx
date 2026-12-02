import Link from "next/link";
import { BRAND } from "@/lib/brand";

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex shrink-0 items-center gap-2 rounded-[6px] text-sheet" aria-label={`${BRAND.name}, ana sayfa`}>
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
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
      <span className="font-display text-[1.3rem] leading-none font-bold tracking-[-0.02em]">{BRAND.name}</span>
    </Link>
  );
}
