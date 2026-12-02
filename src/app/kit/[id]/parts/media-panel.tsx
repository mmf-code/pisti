"use client";

import { useRef, useState } from "react";
import type { Scene } from "@/lib/agent-scene";
import type { Kit } from "@/lib/kit";
import type { Phase } from "@/lib/view";
import { AgentStage } from "./agent-table";

type Slide = { key: "agent" | "site" | "scene" | "video"; label: string };
const AGENT: Slide = { key: "agent", label: "Ajan" };
const SLIDES: Slide[] = [
  { key: "site", label: "Sitedeki" },
  { key: "scene", label: "Üretilen" },
  { key: "video", label: "Video" },
];

export function MediaPanel({
  kit,
  scene: agent,
  live,
  imagePhase,
  videoPhase,
  imageNote,
  videoNote,
}: {
  kit: Kit;
  scene: Scene;
  live: boolean;
  imagePhase: Phase;
  videoPhase: Phase;
  imageNote?: string;
  videoNote?: string;
}) {
  const img = kit.media.image;
  const vid = kit.media.video;
  const slides = live ? [AGENT, ...SLIDES] : SLIDES;
  const [picked, setPicked] = useState<Slide["key"] | null>(null);
  const current = picked && slides.some((s) => s.key === picked) ? picked : live ? "agent" : img.url ? "scene" : "site";
  const idx = slides.findIndex((s) => s.key === current);
  const start = useRef<number | null>(null);
  const go = (i: number) => setPicked(slides[Math.max(0, Math.min(slides.length - 1, i))].key);
  const hiddenUnless = (key: Slide["key"]) => key !== current;
  const name = kit.product?.name ?? "Ürün";
  const scene = kit.scene?.evidence[0];

  return (
    <div
      className="relative min-h-[280px] flex-1 touch-pan-y overflow-hidden rounded-[14px] border border-rule bg-[#e4e8e3] select-none max-[1099px]:aspect-[4/3] max-[1099px]:flex-none"
      aria-roledescription="galeri"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button,video")) return;
        start.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (start.current == null) return;
        const dx = e.clientX - start.current;
        start.current = null;
        if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="flex h-full transition-transform duration-[380ms] ease-[var(--ease-out)] motion-reduce:transition-none" style={{ transform: `translateX(${-idx * 100}%)` }}>
        {live && (
          <figure className="relative h-full w-full shrink-0 bg-sheet" aria-label="Ajan çalışıyor" aria-hidden={hiddenUnless("agent")} inert={hiddenUnless("agent")}>
            <AgentStage scene={agent} />
          </figure>
        )}
        <figure className="relative h-full w-full shrink-0 bg-white" aria-label="Sitedeki fotoğraf" aria-hidden={hiddenUnless("site")}>
          {kit.product?.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={kit.product.imageUrl} alt={name} referrerPolicy="no-referrer" className="h-full w-full object-contain p-6" draggable={false} />
          ) : (
            <Waiting waiting={!kit.product && live} text="Ürün sayfanız okunuyor." stopped={kit.product ? "Sitede fotoğraf bulunamadı." : "Ürün sayfanız okunamadı."} />
          )}
        </figure>
        <figure className="relative h-full w-full shrink-0" aria-label="Üretilen kullanım sahnesi" aria-hidden={hiddenUnless("scene")}>
          {img.url && scene && (
            <figcaption className="absolute inset-x-3 top-3 z-[1] max-w-[46ch] rounded-[10px] bg-sheet/92 px-3 py-2 text-[0.8rem] leading-snug text-ink-2 shadow-[0_1px_0_var(--rule)]">
              Sahne bir müşteri yorumundan seçildi:{" "}
              <a href={scene.sourceUrl} target="_blank" rel="noreferrer" tabIndex={current === "scene" ? 0 : -1} className="text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink">
                “{scene.quote}”
              </a>
            </figcaption>
          )}
          {img.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img.url} alt={`${name} kullanım sahnesi`} className="h-full w-full object-cover" draggable={false} />
          ) : (
            <Waiting waiting={imagePhase === "waiting"} text="Gerçek fotoğraftan kullanım sahnesi üretiliyor. Genelde 15 saniye sürer." stopped={`Sahne üretilemedi${imageNote ? `: ${imageNote}` : "."}`} />
          )}
        </figure>
        <figure className="relative h-full w-full shrink-0 bg-ink" aria-label="Video" aria-hidden={hiddenUnless("video")}>
          {vid.url ? (
            <video src={vid.url} poster={vid.posterUrl ?? img.url} controls muted loop playsInline autoPlay={current === "video"} className="h-full w-full object-cover" />
          ) : (
            <Waiting
              dark
              waiting={videoPhase === "waiting"}
              text={img.url ? "Video sahneden üretiliyor. Genelde 10 saniye sürer." : "Video, sahne görseli hazır olunca başlar."}
              stopped={`Video üretilemedi${videoNote ? `: ${videoNote}` : "."}`}
            />
          )}
        </figure>
      </div>

      <div className="absolute bottom-3.5 left-3.5 flex rounded-[10px] bg-ink p-[3px]" role="tablist" aria-label="Görseller">
        {slides.map((s, i) => {
          const ready = s.key === "agent" ? true : s.key === "site" ? Boolean(kit.product?.imageUrl) : s.key === "scene" ? Boolean(img.url) : Boolean(vid.url);
          return (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={i === idx}
              onClick={() => go(i)}
              className={`h-[30px] rounded-[7px] px-3 text-[0.82rem] font-semibold whitespace-nowrap transition-colors duration-150 ${
                i === idx ? "bg-sheet text-ink" : "text-[#c3ccc6] hover:text-sheet"
              }`}
            >
              {s.label}
              {!ready && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-current align-middle opacity-50" aria-label="hazırlanıyor" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Waiting({ waiting, text, stopped, dark }: { waiting: boolean; text: string; stopped: string; dark?: boolean }) {
  return (
    <div className={`grid h-full place-items-center p-8 text-center ${dark ? "text-[#c3ccc6]" : "text-ink-2"}`}>
      <div className="max-w-[30ch]">
        {waiting && (
          <span className={`mx-auto mb-3 block h-1 w-28 overflow-hidden rounded-full ${dark ? "bg-[#2d3933]" : "bg-rule"}`} aria-hidden>
            <span className={`block h-full w-1/3 animate-[slide_1.4s_var(--ease-out)_infinite] rounded-full motion-reduce:animate-none ${dark ? "bg-sheet" : "bg-ink"}`} />
          </span>
        )}
        <p className="text-[0.93rem]">{waiting ? text : stopped}</p>
      </div>
    </div>
  );
}
