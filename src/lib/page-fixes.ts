import type { Evidence } from "./kit";

/** The shape of the "changes for your page" part of a kit. */
export type VoiceGroup = "praised" | "complaints" | "questions";
export type Signal = "praise" | "complaint" | "question";
export type FixAction = "add" | "rewrite" | "answer";
export type FixWhere = "title" | "description" | "bullet" | "faq";
export type CoachVia = "agent" | "fallback" | "none";

export type PageFix = {
  id: string;
  topic: string;
  signal: Signal;
  /** The voice item on the dashboard this fix answers. */
  insight: { group: VoiceGroup; index: number };
  mentions: number;
  evidence: Evidence[];
  /** A quote found on the brand's page; null means the page was searched and it was not found. */
  onPage: string | null;
  action: FixAction;
  where: FixWhere;
  /** The line to paste. */
  text: string;
  /** The customer question, when `where` is "faq". */
  question?: string;
};

export type PageFixes = {
  /** False when the brand's page could not be read: then no fix says anything about the page. */
  pageRead: boolean;
  items: PageFix[];
  /** Proposals that did not pass the checks. */
  rejected: number;
  via: CoachVia;
};
