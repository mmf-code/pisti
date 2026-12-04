import type { StepId } from "./kit";

/** The shape of an agent answer, as the ask panel draws it. */
export type SourceKind = "review" | "question" | "offer" | "market" | "product" | "signal" | "fix" | "voice" | "channel" | "step" | "live" | "calc";

export type SourceRef = {
  id: string;
  kind: SourceKind;
  label: string;
  site?: string;
  /** The first link; `urls` holds all of them. */
  url?: string;
  urls: string[];
  /** The step that produced this data, or "ask" for something read or calculated at question time. */
  step: StepId | "ask";
  stepLabel: string;
};

export type AskSentence = { text: string; sources: SourceRef[] };
export type AskDropped = { text: string; reason: string };
export type LiveLog = { url: string; via: string; ok: boolean; ms: number; note: string };
export type AskTrace = { tool: string; input: Record<string, unknown>; returned: SourceRef[]; live?: LiveLog };

export type AskResult = {
  question: string;
  sentences: AskSentence[];
  dropped: AskDropped[];
  /** True when no sentence survived and a fixed line is shown instead. */
  fallback: boolean;
  trace: AskTrace[];
  model: string;
  ms: number;
};
