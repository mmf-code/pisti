import type { Depth } from "./depth";
import type { PageFixes } from "./page-coach";

export type StepId = "source" | "discover" | "sources" | "analysis" | "signals" | "copy" | "fixes" | "image" | "video";

export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";

export type Step = {
  id: StepId;
  label: string;
  sponsor: "Wiro" | "Scrape.do" | "fal" | "Wiro + Scrape.do";
  status: StepStatus;
  startedAt?: number;
  endedAt?: number;
  note?: string;
};

export type Offer = {
  site: string;
  url: string;
  seller: string | null;
  price: number | null;
  inStock: boolean | null;
  isSource: boolean;
  outlier?: boolean;
  basketPrice?: number;
  campaign?: string;
};

export type Evidence = { quote: string; sourceUrl: string; site: string };

export type Insight = {
  title: string;
  detail: string;
  mentions: number;
  evidence: Evidence[];
  about?: "product" | "seller";
};

export type CorpusItem = {
  id: string;
  kind: "review" | "question";
  text: string;
  site: string;
  url: string;
  step: "source" | "sources";
  seller?: string;
  rating?: number;
  sample?: "low";
};

export type ReasonId = "iade" | "ariza" | "beklenti" | "olcu" | "kargo" | "fiyat";

export type ReasonCount = {
  id: ReasonId;
  label: string;
  count: number;
  pct: number | null;
  phrase: string;
  lowStar?: { count: number; of: number };
  quotes: { textId: string; quote: string; site: string; url: string }[];
};

export type ReviewSignals = {
  reviewCount: number;
  reasons: ReasonCount[];
  rejected: number;
};

export type MediaJob = {
  status: "pending" | "running" | "done" | "failed";
  model?: string;
  requestId?: string;
  statusUrl?: string;
  responseUrl?: string;
  url?: string;
  posterUrl?: string;
  error?: string;
  startedAt?: number;
  endedAt?: number;
};

export type SourceTrail = {
  url: string;
  site: string;
  role: "input" | "search" | "product" | "aggregator" | "qa" | "reviews";
  ok: boolean;
  ms: number;
  note?: string;
};

export type EditPreset = "white" | "square" | "story" | "custom";

export type ImageEdit = {
  id: string;
  preset: EditPreset;
  label: string;
  baseUrl: string;
  status: "running" | "done" | "failed";
  model: string;
  requestId?: string;
  statusUrl?: string;
  responseUrl?: string;
  url?: string;
  error?: string;
  startedAt: number;
  endedAt?: number;
  prompt?: string;
  aspectRatio?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  contentType?: string;
  description?: string;
};

export type ToolCall = {
  at: number;
  step?: StepId;
  tool: "Scrape.do" | "Wiro" | "fal";
  what: string;
  target: string;
  ms: number | null;
  ok: boolean;
  meta?: string;
  state?: "running";
  id?: string;
};

export type Kit = {
  id: string;
  createdAt: number;
  updatedAt: number;
  inputUrl: string;
  depth?: Depth;
  ownerHash?: string;
  status: "running" | "done" | "failed";
  steps: Step[];
  product?: {
    name: string;
    brand: string;
    modelCode: string;
    category: string;
    imageUrl: string | null;
    sourceSite: string;
    sourceUrl: string;
    rating: number | null;
    ratingCount: number | null;
    facts: string[];
    fromLink?: boolean;
  };
  offers: Offer[];
  market?: {
    min: number;
    max: number;
    median: number;
    sourcePrice: number | null;
    positionPct: number | null;
    siteCount: number;
    summary: string;
  };
  voice?: {
    praised: Insight[];
    complaints: Insight[];
    questions: Insight[];
    reviewCount: number;
    partial?: boolean;
  };
  copy?: {
    title: string;
    shortDescription: string;
    bullets: string[];
    faq: { question: string; answer: string; sourceUrl?: string };
  };
  fixes?: PageFixes;
  corpus?: CorpusItem[];
  signals?: ReviewSignals;
  media: { image: MediaJob; video: MediaJob };
  scene?: { summary: string; evidence: Evidence[] };
  edits?: ImageEdit[];
  sources: SourceTrail[];
  calls?: ToolCall[];
  errors: string[];
};

export const STEP_DEFS: Omit<Step, "status">[] = [
  { id: "source", label: "Ajan linki okur, plan yapar", sponsor: "Wiro + Scrape.do" },
  { id: "discover", label: "Seçtiği sitelerde ara", sponsor: "Wiro + Scrape.do" },
  { id: "sources", label: "Kaynakları tara", sponsor: "Wiro + Scrape.do" },
  { id: "analysis", label: "Müşteri sesini analiz et", sponsor: "Wiro" },
  { id: "signals", label: "İade ve şikâyet sinyallerini say", sponsor: "Wiro" },
  { id: "copy", label: "Ürün sayfası metnini yaz", sponsor: "Wiro" },
  { id: "fixes", label: "Sayfanız için değişiklikleri çıkar", sponsor: "Wiro" },
  { id: "image", label: "Kullanım sahnesi görseli", sponsor: "fal" },
  { id: "video", label: "5 saniyelik video", sponsor: "fal" },
];

export const RUN_LIMIT_MS = 300_000 + 30_000;

export function settleStale(kit: Kit, now = Date.now()): Kit {
  if (kit.status !== "running" || now - kit.createdAt <= RUN_LIMIT_MS) return kit;
  const cut = "Süre sınırında kesildi";
  const media = { ...kit.media };
  for (const key of ["image", "video"] as const) {
    if (media[key].status === "running" && !media[key].requestId) media[key] = { ...media[key], status: "failed", error: cut };
  }
  return {
    ...kit,
    status: "failed",
    steps: kit.steps.map((s) =>
      s.status === "running" ? { ...s, status: "failed", note: cut } : s.status === "pending" ? { ...s, status: "skipped" } : s,
    ),
    media,
    errors: [...kit.errors, `Çalışma ${Math.round(RUN_LIMIT_MS / 1000)} saniyelik süre sınırında kesildi; okunabilen kısım duruyor.`],
  };
}

export function newKit(id: string, inputUrl: string): Kit {
  const now = Date.now();
  return {
    id,
    createdAt: now,
    updatedAt: now,
    inputUrl,
    status: "running",
    steps: STEP_DEFS.map((s) => ({ ...s, status: "pending" })),
    offers: [],
    media: { image: { status: "pending" }, video: { status: "pending" } },
    sources: [],
    calls: [],
    errors: [],
  };
}
