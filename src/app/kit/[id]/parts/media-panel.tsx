"use client";

import { useEffect, useRef, useState } from "react";
import type { Scene } from "@/lib/agent-scene";
import { EDIT_PRESETS, INSTRUCTION_MAX, INSTRUCTION_MIN, MAX_EDITS, MAX_RUNNING, PRESET_ORDER } from "@/lib/edit-presets";
import type { EditPreset, ImageEdit, Kit } from "@/lib/kit";
import type { Phase } from "@/lib/view";
import { AgentStage } from "./agent-table";
import { secs } from "./format";

type Slide = { key: "agent" | "site" | "scene" | "video" | "edits"; label: string };
const AGENT: Slide = { key: "agent", label: "Ajan" };
const EDITS: Slide = { key: "edits", label: "Düzenlenen" };
const EDIT_POLL_MS = 2000;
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
  const [edits, setEdits] = useState<ImageEdit[]>(kit.edits ?? []);
  const [givenEdits, setGivenEdits] = useState(kit.edits);
  if (kit.edits !== givenEdits) {
    setGivenEdits(kit.edits);
    setEdits(kit.edits ?? []);
  }
  const [pickedEdit, setPickedEdit] = useState<string | null>(null);
  const shownEdit = edits.find((e) => e.id === pickedEdit) ?? edits[edits.length - 1];
  const editing = edits.some((e) => e.status === "running");
  const [canEdit, setCanEdit] = useState(false);
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    if (live) return;
    let gone = false;
    fetch(`/api/kits/${kit.id}/edits`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (!gone && body) setCanEdit(body.canEdit === true);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [live, kit.id]);
  useEffect(() => {
    if (!editing) return;
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/kits/${kit.id}/edits`, { cache: "no-store" });
        if (res.ok) setEdits((await res.json()).edits ?? []);
      } catch {
      }
    }, EDIT_POLL_MS);
    return () => clearInterval(t);
  }, [editing, kit.id]);

  const slides = [...(live ? [AGENT] : []), ...SLIDES, ...(edits.length ? [EDITS] : [])];
  const [picked, setPicked] = useState<Slide["key"] | null>(null);
  const current = picked && slides.some((s) => s.key === picked) ? picked : live ? "agent" : img.url ? "scene" : "site";
  const idx = slides.findIndex((s) => s.key === current);
  const start = useRef<number | null>(null);
  const go = (i: number) => setPicked(slides[Math.max(0, Math.min(slides.length - 1, i))].key);
  const hiddenUnless = (key: Slide["key"]) => key !== current;
  const name = kit.product?.name ?? "Ürün";
  const scene = kit.scene?.evidence[0];
  const originals: Pic[] = live
    ? []
    : [
        ...(kit.product?.imageUrl ? [{ key: "site", label: "Sitedeki fotoğraf", url: kit.product.imageUrl }] : []),
        ...(img.url ? [{ key: "scene", label: "Üretilen sahne", url: img.url }] : []),
      ];
  const startKey = current === "edits" && shownEdit ? shownEdit.id : originals.find((o) => o.key === current)?.key ?? originals[0]?.key;
  const [studio, setStudio] = useState(false);

  return (
    <div className="relative min-h-[280px] flex-1 max-[1099px]:aspect-[4/3] max-[1099px]:flex-none">
    <div
      className="absolute inset-0 touch-pan-y overflow-hidden rounded-[14px] border border-rule bg-[#e4e8e3] select-none"
      aria-roledescription="galeri"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button,video,a,input,[role=dialog]")) return;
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
        {edits.length > 0 && (
          <figure className="relative h-full w-full shrink-0 bg-white" aria-label="Düzenlenen görseller" aria-hidden={hiddenUnless("edits")} inert={hiddenUnless("edits")}>
            {shownEdit && <EditView edit={shownEdit} name={name} />}
            {edits.length > 1 && (
              <ul className="absolute top-3 right-3 z-[1] flex max-w-[60%] flex-wrap justify-end gap-1.5" aria-label="Düzenlemeler">
                {edits.map((e, i) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setPickedEdit(e.id)}
                      aria-pressed={e.id === shownEdit?.id}
                      aria-label={`${i + 1}. düzenleme: ${e.label}`}
                      title={e.label}
                      className={`grid h-9 w-9 place-items-center overflow-hidden rounded-[7px] border bg-white transition-[translate,border-color] duration-150 ease-[var(--ease-out)] hover:-translate-y-0.5 ${
                        e.id === shownEdit?.id ? "border-ink" : e.status === "failed" ? "border-complaint" : "border-rule-strong"
                      }`}
                    >
                      {e.status === "done" && e.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.url} alt="" className="h-full w-full object-cover" draggable={false} />
                      ) : e.status === "running" ? (
                        <span className="relative h-2 w-2 rounded-full bg-ink">
                          <span className="pulse absolute inset-0" aria-hidden />
                        </span>
                      ) : (
                        <span className="num text-[0.72rem] font-bold text-complaint">{i + 1}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </figure>
        )}
      </div>

      <div className="absolute bottom-3.5 left-3.5 flex rounded-[10px] bg-ink p-[3px]" role="tablist" aria-label="Görseller">
        {slides.map((s, i) => {
          const ready =
            s.key === "agent" ? true : s.key === "site" ? Boolean(kit.product?.imageUrl) : s.key === "scene" ? Boolean(img.url) : s.key === "edits" ? !editing : Boolean(vid.url);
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
      {!canEdit && locked && (
        <p role="status" className="absolute right-3.5 bottom-[3.6rem] z-[2] max-w-[260px] rounded-[10px] bg-ink px-3 py-2 text-[0.8rem] leading-[1.4] text-sheet shadow-[0_12px_24px_-14px_rgb(23_32_27/0.7)]">
          Görseli yalnız kiti başlatan tarayıcı düzenler. Kendi linkinizi taratın, bu düğme açılır.
        </p>
      )}
      {originals.length > 0 && startKey && (
        <button
          type="button"
          aria-expanded={canEdit ? undefined : locked}
          onClick={() => (canEdit ? setStudio(true) : setLocked((v) => !v))}
          className="absolute right-3.5 bottom-3.5 z-[1] h-9 rounded-[10px] bg-ink px-3.5 text-[0.84rem] font-semibold text-sheet transition-transform duration-150 ease-[var(--ease-out)] hover:bg-[#26322c] active:scale-[0.97] max-sm:bottom-[56px]"
        >
          Düzenle
        </button>
      )}
      {studio && startKey && (
        <EditStudio
          kitId={kit.id}
          name={name}
          originals={originals}
          edits={edits}
          startKey={startKey}
          onStarted={(e) => {
            setEdits((xs) => [...xs, e]);
            setPickedEdit(e.id);
            setPicked("edits");
          }}
          onClose={() => setStudio(false)}
        />
      )}
    </div>
  );
}

function EditView({ edit, name }: { edit: ImageEdit; name: string }) {
  return (
    <>
      <figcaption className="absolute top-3 left-3 z-[1] flex max-w-[min(46ch,55%)] items-baseline gap-2 rounded-[10px] bg-sheet/92 px-3 py-2 text-[0.8rem] leading-snug shadow-[0_1px_0_var(--rule)]">
        <span className="min-w-0 truncate font-semibold" title={edit.label}>
          {edit.label}
        </span>
        {edit.status === "done" && edit.url && (
          <a href={edit.url} target="_blank" rel="noreferrer" className="flex-none text-ink-2 underline decoration-rule-strong underline-offset-2 hover:text-ink">
            Tam boy aç
          </a>
        )}
      </figcaption>
      {edit.status === "done" && edit.url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={edit.url} alt={`${name}: ${edit.label}`} className="h-full w-full object-contain p-6 pt-14" draggable={false} />
      ) : (
        <Waiting waiting={edit.status === "running"} text="fal görseli düzenliyor. Genelde 15 saniye sürer." stopped={`Düzenlenemedi${edit.error ? `: ${edit.error}` : "."}`} />
      )}
    </>
  );
}

type Pic = { key: string; label: string; url: string };

const clock = () => Date.now();

function EditStudio({
  kitId,
  name,
  originals,
  edits,
  startKey,
  onStarted,
  onClose,
}: {
  kitId: string;
  name: string;
  originals: Pic[];
  edits: ImageEdit[];
  startKey: string;
  onStarted: (e: ImageEdit) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(startKey);
  const [before, setBefore] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const edit = edits.find((e) => e.id === selected);
  const original = originals.find((o) => o.key === selected);
  const runningCount = edits.filter((e) => e.status === "running").length;
  useEffect(() => {
    if (!runningCount) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [runningCount]);

  const shown = edit ? (edit.status === "done" && !before ? edit.url : edit.baseUrl) : original?.url;
  const label = edit ? edit.label : (original?.label ?? "");
  const keyOf = (url: string) => originals.find((o) => o.url === url)?.key ?? edits.find((e) => e.status === "done" && e.url === url)?.id ?? null;
  const baseKey = edit ? (edit.status === "done" ? edit.id : keyOf(edit.baseUrl)) : (original?.key ?? null);
  const baseLabel = !baseKey ? "" : (originals.find((o) => o.key === baseKey)?.label ?? edits.find((e) => e.id === baseKey)?.label ?? "");
  const left = MAX_EDITS - edits.length;
  const blocked =
    left <= 0
      ? `Bu kitte en fazla ${MAX_EDITS} düzenleme yapılabilir.`
      : runningCount >= MAX_RUNNING
        ? `fal aynı anda ${MAX_RUNNING} düzenleme yapıyor. Biri bitince yenisini isteyin.`
        : !baseKey
          ? "Başlamak için alttan bir görsel seçin."
          : null;
  const instruction = draft.trim();

  const send = async (preset: EditPreset) => {
    if (sending || blocked || !baseKey) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/kits/${kitId}/edits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset, base: baseKey, instruction: preset === "custom" ? instruction : undefined }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.edit) throw new Error(typeof body?.error === "string" ? body.error : "Düzenleme başlatılamadı.");
      setDraft("");
      setBefore(false);
      setNow(clock());
      onStarted(body.edit as ImageEdit);
      setSelected((body.edit as ImageEdit).id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sunucuya ulaşılamadı.");
    } finally {
      setSending(false);
    }
  };

  const strip: { key: string; label: string; url?: string; edit?: ImageEdit }[] = [
    ...originals.map((o) => ({ key: o.key, label: o.key === "site" ? "Site" : "Sahne", url: o.url })),
    ...edits.map((e, i) => ({ key: e.id, label: `${i + 1}. ${e.label}`, url: e.status === "done" ? e.url : e.baseUrl, edit: e })),
  ];

  return (
    <dialog
      ref={dialog}
      aria-label="Görsel düzenleme"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-dvw max-w-none border-0 bg-kitchen p-0 text-kitchen-ink"
    >
      <div className="flex h-full flex-col overflow-auto min-[900px]:grid min-[900px]:grid-cols-[minmax(0,1fr)_360px] min-[900px]:grid-rows-[auto_minmax(0,1fr)_auto] min-[900px]:overflow-hidden">
        <header className="flex flex-none items-center gap-3 border-b border-kitchen-line px-4 py-3 min-[900px]:col-span-2">
          <h2 className="font-display text-[1.05rem] font-bold">Görsel düzenleme</h2>
          <span className="min-w-0 truncate text-[0.84rem] text-kitchen-dim">{name}</span>
          <button type="button" onClick={onClose} className="btn ml-auto h-8 min-h-0 flex-none border border-kitchen-line px-3 text-[0.82rem] text-kitchen-ink hover:border-kitchen-dim">
            Kapat
          </button>
        </header>

        <figure className="relative flex h-[46dvh] min-h-0 flex-none items-center justify-center overflow-hidden bg-[#0b100d] p-4 min-[900px]:col-start-1 min-[900px]:row-start-2 min-[900px]:h-auto min-[900px]:p-8">
          {shown && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={shown}
              src={shown}
              alt={`${name}: ${label}`}
              referrerPolicy="no-referrer"
              className={`max-h-full max-w-full rounded-[6px] object-contain transition-opacity duration-300 ${edit && edit.status !== "done" ? "opacity-35" : ""}`}
              draggable={false}
            />
          )}
          <figcaption className="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-[9px] bg-kitchen/90 px-3 py-1.5 text-[0.8rem]">
            <span className="min-w-0 truncate font-semibold" title={label}>
              {edit && edit.status === "done" ? (before ? "Önce: " : "Sonra: ") : ""}
              {label}
            </span>
            {edit?.status === "done" && edit.url && (
              <a href={edit.url} target="_blank" rel="noreferrer" className="flex-none text-kitchen-dim underline underline-offset-2 hover:text-kitchen-ink">
                Tam boy aç
              </a>
            )}
          </figcaption>
          {edit?.status === "done" && (
            <button
              type="button"
              aria-pressed={before}
              onClick={() => setBefore((v) => !v)}
              className={`btn absolute right-3 bottom-3 h-8 min-h-0 border px-3 text-[0.8rem] ${before ? "border-marker bg-marker text-ink" : "border-kitchen-line bg-kitchen/90 text-kitchen-ink hover:border-kitchen-dim"}`}
            >
              {before ? "Sonrayı göster" : "Öncesini göster"}
            </button>
          )}
          {edit?.status === "running" && (
            <p role="status" className="absolute inset-x-0 bottom-6 mx-auto flex w-fit items-center gap-2 rounded-full bg-kitchen/95 px-4 py-2 text-[0.86rem]">
              <span className="relative h-2 w-2 flex-none rounded-full bg-marker">
                <span className="pulse absolute inset-0" aria-hidden />
              </span>
              fal düzenliyor
              <span className="num text-kitchen-dim">{secs(Math.max(0, now - edit.startedAt))}</span>
            </p>
          )}
          {edit?.status === "failed" && (
            <p role="status" className="absolute inset-x-4 bottom-6 mx-auto w-fit max-w-[44ch] rounded-[10px] bg-kitchen/95 px-4 py-2 text-center text-[0.86rem] text-[#f0a493]">
              Düzenlenemedi{edit.error ? `: ${edit.error}` : "."} Görsel değişmedi.
            </p>
          )}
        </figure>

        <ul className="scroll-quiet flex flex-none gap-2.5 overflow-x-auto border-t border-kitchen-line px-4 py-3 min-[900px]:col-start-1 min-[900px]:row-start-3" aria-label="Görseller">
          {strip.map((x) => (
            <li key={x.key} className="w-16 flex-none">
              <button
                type="button"
                onClick={() => {
                  setSelected(x.key);
                  setBefore(false);
                }}
                aria-pressed={selected === x.key}
                title={x.label}
                className={`relative grid h-16 w-16 place-items-center overflow-hidden rounded-[8px] border bg-[#0b100d] transition-[translate,border-color] duration-150 ease-[var(--ease-out)] hover:-translate-y-0.5 ${
                  selected === x.key ? "border-marker ring-1 ring-marker" : x.edit?.status === "failed" ? "border-[#e0846f]" : "border-kitchen-line"
                }`}
              >
                {x.url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={x.url} alt="" referrerPolicy="no-referrer" className={`h-full w-full object-cover ${x.edit && x.edit.status !== "done" ? "opacity-35" : ""}`} draggable={false} />
                )}
                {x.edit?.status === "running" && (
                  <span className="absolute h-2 w-2 rounded-full bg-marker">
                    <span className="pulse absolute inset-0" aria-hidden />
                  </span>
                )}
              </button>
              <span className="mt-1 block truncate text-[0.68rem] text-kitchen-dim">{x.label}</span>
            </li>
          ))}
        </ul>

        <aside className="flex-none border-t border-kitchen-line bg-kitchen-2 px-4 py-4 min-[900px]:col-start-2 min-[900px]:row-span-2 min-[900px]:row-start-2 min-[900px]:overflow-auto min-[900px]:border-t-0 min-[900px]:border-l">
          <p className="text-[0.78rem] text-kitchen-dim">
            Başlangıç: <span className="text-kitchen-ink">{baseKey ? baseLabel : "bir görsel seçin"}</span>
          </p>
          {runningCount > 0 && (
            <p role="status" className="mt-1.5 flex items-center gap-2 text-[0.78rem] text-kitchen-dim">
              <span className="relative h-1.5 w-1.5 flex-none rounded-full bg-marker">
                <span className="pulse absolute inset-0" aria-hidden />
              </span>
              fal {runningCount} düzenleme yapıyor. Yenisini de isteyebilirsiniz.
            </p>
          )}
          <h3 className="mt-3 text-[0.86rem] font-semibold">Hazır düzenlemeler</h3>
          <ul className="mt-2 space-y-1.5">
            {PRESET_ORDER.map((p) => (
              <li key={p}>
                <button
                  type="button"
                  disabled={sending || Boolean(blocked)}
                  onClick={() => send(p)}
                  className="w-full rounded-[10px] border border-kitchen-line bg-kitchen px-3 py-2 text-left transition-colors duration-150 hover:border-kitchen-dim disabled:opacity-45"
                >
                  <span className="block text-[0.88rem] font-semibold">{EDIT_PRESETS[p].label}</span>
                  <span className="block text-[0.76rem] text-kitchen-dim">{EDIT_PRESETS[p].hint}</span>
                </button>
              </li>
            ))}
          </ul>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (instruction.length >= INSTRUCTION_MIN) send("custom");
            }}
          >
            <label htmlFor="edit-instruction" className="text-[0.86rem] font-semibold">
              Kendi isteğiniz
            </label>
            <textarea
              id="edit-instruction"
              rows={3}
              value={draft}
              maxLength={INSTRUCTION_MAX}
              disabled={sending || Boolean(blocked)}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (instruction.length >= INSTRUCTION_MIN) send("custom");
                }
              }}
              placeholder="Örnek: zemini açık meşe parke yap, ışığı sabah güneşi gibi yumuşat"
              className="mt-1 w-full resize-none rounded-[10px] border border-kitchen-line bg-kitchen px-3 py-2 text-[1rem] leading-[1.4] text-kitchen-ink outline-offset-2 placeholder:text-kitchen-dim disabled:opacity-45 sm:text-[0.88rem]"
            />
            <button
              type="submit"
              disabled={sending || Boolean(blocked) || instruction.length < INSTRUCTION_MIN}
              className="btn mt-2 h-10 min-h-0 w-full bg-marker text-[0.9rem] text-ink hover:bg-[#f8e46a] disabled:opacity-45"
            >
              {sending ? "fal'a gönderiliyor" : "Uygula"}
            </button>
          </form>
          {(error || blocked) && <p className="mt-2 text-[0.8rem] text-[#f0a493]">{error ?? blocked}</p>}
          {edit && edit.status !== "running" && <FalResult edit={edit} />}
          <p className="mt-4 text-[0.76rem] leading-[1.45] text-kitchen-dim">
            Ürünün kendisi aynı kalır. Bu kitte {Math.max(0, left)} düzenleme hakkı var.
          </p>
        </aside>
      </div>
    </dialog>
  );
}

const kb = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB` : `${Math.round(n / 1000)} KB`);

function FalResult({ edit }: { edit: ImageEdit }) {
  const rows: [string, string][] = [
    ["Model", edit.model],
    ...(edit.requestId ? ([["İstek", edit.requestId]] as [string, string][]) : []),
    ...(edit.endedAt ? ([["Süre", secs(edit.endedAt - edit.startedAt)]] as [string, string][]) : []),
    ...(edit.width && edit.height ? ([["Boyut", `${edit.width} × ${edit.height} px`]] as [string, string][]) : []),
    ...(edit.fileSize ? ([["Dosya", `${(edit.contentType ?? "image/png").replace("image/", "").toUpperCase()}, ${kb(edit.fileSize)}`]] as [string, string][]) : []),
    ...(edit.aspectRatio ? ([["Oran", edit.aspectRatio === "auto" ? "görselin kendi oranı" : edit.aspectRatio]] as [string, string][]) : []),
  ];
  return (
    <section aria-label="fal yanıtı" className="mt-4 rounded-[10px] border border-kitchen-line bg-kitchen px-3 py-2.5">
      <div className="flex items-center gap-2">
        <h3 className="text-[0.86rem] font-semibold">fal yanıtı</h3>
        <span className={`text-[0.76rem] ${edit.status === "done" ? "text-[#9fd3a8]" : "text-[#f0a493]"}`}>{edit.status === "done" ? "tamamlandı" : "başarısız"}</span>
        {edit.status === "done" && edit.url && (
          <a href={edit.url} download target="_blank" rel="noreferrer" className="btn ml-auto h-7 min-h-0 border border-kitchen-line px-2.5 text-[0.76rem] text-kitchen-ink hover:border-kitchen-dim">
            İndir
          </a>
        )}
      </div>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[0.76rem]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-kitchen-dim">{k}</dt>
            <dd className="num min-w-0 truncate" title={v}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
      {edit.error && <p className="mt-2 text-[0.76rem] text-[#f0a493]">{edit.error}</p>}
      {edit.description && <p className="mt-2 text-[0.76rem] leading-[1.45] text-kitchen-ink">{edit.description}</p>}
      {edit.prompt && (
        <details className="mt-2 text-[0.76rem]">
          <summary className="cursor-pointer text-kitchen-dim hover:text-kitchen-ink">fal&apos;a giden komut</summary>
          <p className="mt-1 leading-[1.45] text-kitchen-ink">{edit.prompt}</p>
        </details>
      )}
    </section>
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
