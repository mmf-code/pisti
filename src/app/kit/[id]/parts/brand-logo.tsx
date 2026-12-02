"use client";

import { useState } from "react";

const BRANDFETCH_CLIENT = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID || "";

export function BrandLogo({ host, local, mono, size }: { host: string | null; local: string | null; mono: string; size: number }) {
  const chain = [
    local,
    host ? `https://cdn.brandfetch.io/${encodeURIComponent(host)}/w/128/h/128/fallback/404/icon?c=${BRANDFETCH_CLIENT}` : null,
    host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64` : null,
  ].filter((x): x is string => Boolean(x));
  const [at, setAt] = useState(0);

  if (at >= chain.length) {
    return (
      <span aria-hidden className="grid place-items-center font-display font-bold text-ink-2" style={{ width: size, height: size, fontSize: size * 0.52, lineHeight: 1 }}>
        {mono}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={chain[at]}
      alt=""
      width={size}
      height={size}
      draggable={false}
      referrerPolicy="strict-origin-when-cross-origin"
      onError={() => setAt((i) => i + 1)}
      className="rounded-[3px] object-contain"
      style={{ width: size, height: size }}
    />
  );
}
