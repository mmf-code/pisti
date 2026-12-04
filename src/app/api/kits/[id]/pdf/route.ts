import { renderKitPdf } from "@/lib/pdf";
import { getKit } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

// One rendered PDF per kit version, so repeated downloads do not re-fetch images or re-render.
const cache = new Map<string, Buffer>();

// At most 20 new renders a minute for this server process.
const WINDOW_MS = 60_000;
const PER_WINDOW = 20;
let renders: number[] = [];

function mayRender(): boolean {
  const now = Date.now();
  renders = renders.filter((t) => now - t < WINDOW_MS);
  if (renders.length >= PER_WINDOW) return false;
  renders.push(now);
  return true;
}

function fileSlug(name: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u" };
  return (
    name
      .replace(/[çğıİöşüÇĞÖŞÜ]/g, (ch) => map[ch] ?? ch)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "urun"
  );
}

export async function GET(req: Request, ctx: RouteContext<"/api/kits/[id]/pdf">) {
  const { id } = await ctx.params;
  const kit = await getKit(id);
  if (!kit) return Response.json({ error: "Kit bulunamadı" }, { status: 404 });

  // The kit link printed in the PDF comes from configuration when set, never from a client header alone.
  const origin = process.env.SITE_URL?.replace(/\/$/, "") || new URL(req.url).origin;
  const key = `${origin}:${id}:${kit.updatedAt}`;
  let pdf = cache.get(key);
  if (!pdf) {
    if (!mayRender()) return Response.json({ error: "Çok fazla PDF isteği. Bir dakika sonra tekrar deneyin." }, { status: 429 });
    const kitUrl = `${origin}/kit/${id}`;
    pdf = await renderKitPdf(kit, kitUrl);
    if (cache.size > 50) cache.delete(cache.keys().next().value!);
    cache.set(key, pdf);
  }
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileSlug(kit.product?.name ?? "urun")}-satis-kiti.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
