import { NO_ENGINE } from "@/lib/edition";

// Starting a kit from a link needs the engine, which this edition does not include.
export async function POST() {
  return Response.json({ error: NO_ENGINE.scan }, { status: 501 });
}
