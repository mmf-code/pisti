import { NO_ENGINE } from "@/lib/edition";
import { getKit } from "@/lib/store";

// The edits a kit already holds. No browser may start a new one in this edition.
export async function GET(_req: Request, ctx: RouteContext<"/api/kits/[id]/edits">) {
  const { id } = await ctx.params;
  const kit = await getKit(id);
  if (!kit) return Response.json({ error: "Kit bulunamadı" }, { status: 404 });
  return Response.json({ edits: kit.edits ?? [], canEdit: false }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST() {
  return Response.json({ error: NO_ENGINE.edit }, { status: 501 });
}
