import type { Kit } from "@/lib/kit";

export function host(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
}

export function secs(ms: number) {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} sn`;
}

export function isLive(k: Kit) {
  return k.status === "running" || k.media.image.status === "running" || k.media.video.status === "running";
}

export const fmtInt = (n: number) => n.toLocaleString("tr-TR");

export function totalMs(kit: Kit, now: number) {
  if (isLive(kit)) return now - kit.createdAt;
  const ended = kit.steps.map((s) => s.endedAt ?? 0);
  return Math.max(...ended, kit.updatedAt) - kit.createdAt;
}

export type InsightRef = { group: "praised" | "complaints" | "questions"; index: number };
