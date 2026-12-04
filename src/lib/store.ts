import "server-only";
import { EXAMPLE_KITS } from "./examples";
import type { Kit } from "./kit";

// The open-source edition keeps no kit storage. A kit is one of the frozen examples in ./examples.
export async function getKit(id: string): Promise<Kit | null> {
  if (!/^[a-z0-9]{6,32}$/.test(id)) return null;
  return structuredClone(EXAMPLE_KITS.get(id)) ?? null;
}
