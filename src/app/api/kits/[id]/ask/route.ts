import { NO_ENGINE } from "@/lib/edition";

// Answering a question about a kit needs the engine, which this edition does not include.
export async function POST() {
  return Response.json({ error: NO_ENGINE.ask }, { status: 501 });
}
