import { settleStale } from "@/lib/kit";
import { getKit } from "@/lib/store";

export async function GET(_req: Request, ctx: RouteContext<"/api/kits/[id]">) {
  const { id } = await ctx.params;
  const kit = await getKit(id);
  if (!kit) return Response.json({ error: "Kit bulunamadı" }, { status: 404 });
  return Response.json(settleStale(kit), { headers: { "Cache-Control": "no-store" } });
}
