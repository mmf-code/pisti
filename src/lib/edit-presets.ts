import type { EditPreset } from "./kit";

export type PresetSpec = { label: string; hint: string; prompt: string; aspectRatio: string };

export const EDIT_PRESETS: Record<Exclude<EditPreset, "custom">, PresetSpec> = {
  white: {
    label: "Beyaz arka plan",
    hint: "Pazaryeri ana görseli için düz beyaz zemin",
    prompt: "Place the product alone on a pure white seamless studio background, centred, with soft even light and a faint natural shadow under it, as a marketplace main image.",
    aspectRatio: "auto",
  },
  square: {
    label: "Kare (1:1)",
    hint: "Liste ve reklam görseli; ürün kırpılmaz",
    prompt: "Reframe the image as a square. Extend the surroundings naturally around the product; do not crop, move or resize the product.",
    aspectRatio: "1:1",
  },
  story: {
    label: "Dikey (9:16)",
    hint: "Hikâye ve Reels; ürün kırpılmaz",
    prompt: "Reframe the image as a vertical 9:16 story. Extend the surroundings naturally above and below the product; do not crop, move or resize the product.",
    aspectRatio: "9:16",
  },
};

export const PRESET_ORDER = ["white", "square", "story"] as const;

export const KEEP_PRODUCT =
  "Keep the product exactly as in the input image: same shape, colour, proportions, logo, buttons and printed text. Do not add accessories, text overlays or new features.";

export const INSTRUCTION_MIN = 3;
export const INSTRUCTION_MAX = 200;
export const MAX_EDITS = 24;
export const MAX_RUNNING = 4;
