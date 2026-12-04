export const HERO_DESIGN_IDS = ["coffee", "mobile", "brand"] as const;

export type HeroDesignId = (typeof HERO_DESIGN_IDS)[number];

export const HERO_TARGETS = [
  "headline",
  "intro",
  "button",
  "cover",
  "tab",
] as const;

export type HeroTarget = (typeof HERO_TARGETS)[number];

export type HeroSelectable = Exclude<HeroTarget, "tab">;

export type HeroCoverStyle = "block" | "rings" | "swatches";

export interface HeroBeat {
  readonly design: number;
  readonly step: number;
}

export interface HeroTheme {
  readonly surface: string;
  readonly text: string;
  readonly muted: string;
  readonly primary: string;
  readonly accent: string;
  readonly font: string;
  readonly frameRem: number;
  readonly cover: HeroCoverStyle;
  readonly buttonRadius: string;
  readonly radius: string;
}

export interface HeroBox {
  readonly x: string;
  readonly y: string;
  readonly w: string;
  readonly h: string;
}

export interface HeroDesign {
  readonly id: HeroDesignId;
  readonly theme: HeroTheme;
  readonly boxes: Readonly<Record<HeroSelectable, HeroBox>>;
  readonly headlineSize: string;
  readonly headlineWeight: "regular" | "medium" | "bold";
  readonly gap: string;
  readonly padding: string;
}

export const HERO_BEAT_MS = 2200;

export const TYPE_INTERVAL_MS = 38;

export const TYPE_GAP_MS = 220;

export const HERO_INITIAL_BEAT: HeroBeat = { design: 0, step: 0 };

const COFFEE_DESIGN: HeroDesign = {
  id: "coffee",
  theme: {
    surface: "#FFFDF8",
    text: "#1C1917",
    muted: "#78716C",
    primary: "#6D5DFC",
    accent: "#F97362",
    font: "Playfair Display",
    frameRem: 24,
    cover: "block",
    buttonRadius: "9999px",
    radius: "0.125rem",
  },
  boxes: {
    headline: { x: "48", y: "96", w: "420", h: "96" },
    intro: { x: "48", y: "212", w: "420", h: "24" },
    button: { x: "48", y: "252", w: "132", h: "36" },
    cover: { x: "48", y: "308", w: "420", h: "160" },
  },
  headlineSize: "40",
  headlineWeight: "regular",
  gap: "16",
  padding: "20",
};

export const HERO_DESIGNS: readonly HeroDesign[] = [
  COFFEE_DESIGN,
  {
    id: "mobile",
    theme: {
      surface: "#14161F",
      text: "#F4F5FA",
      muted: "#9AA0B4",
      primary: "#34D399",
      accent: "#6366F1",
      font: "Space Grotesk",
      frameRem: 15,
      cover: "rings",
      buttonRadius: "0.75rem",
      radius: "1.75rem",
    },
    boxes: {
      headline: { x: "24", y: "120", w: "342", h: "88" },
      intro: { x: "24", y: "224", w: "342", h: "40" },
      button: { x: "24", y: "280", w: "342", h: "48" },
      cover: { x: "24", y: "344", w: "342", h: "240" },
    },
    headlineSize: "32",
    headlineWeight: "bold",
    gap: "20",
    padding: "24",
  },
  {
    id: "brand",
    theme: {
      surface: "#F6F3FF",
      text: "#1E1B4B",
      muted: "#6B6890",
      primary: "#7C3AED",
      accent: "#F59E0B",
      font: "DM Serif Display",
      frameRem: 20,
      cover: "swatches",
      buttonRadius: "0.375rem",
      radius: "0.5rem",
    },
    boxes: {
      headline: { x: "64", y: "80", w: "480", h: "120" },
      intro: { x: "64", y: "216", w: "480", h: "24" },
      button: { x: "64", y: "256", w: "152", h: "40" },
      cover: { x: "64", y: "320", w: "480", h: "112" },
    },
    headlineSize: "48",
    headlineWeight: "regular",
    gap: "12",
    padding: "32",
  },
];

export function nextBeat(beat: HeroBeat): HeroBeat {
  if (beat.step < HERO_TARGETS.length - 1) {
    return { design: beat.design, step: beat.step + 1 };
  }
  return { design: (beat.design + 1) % HERO_DESIGNS.length, step: 0 };
}

export function beatTarget(beat: HeroBeat): HeroTarget {
  return HERO_TARGETS[beat.step] ?? "headline";
}

export function selectedLayer(beat: HeroBeat): HeroSelectable {
  const target = beatTarget(beat);
  return target === "tab" ? "cover" : target;
}

export function nextDesignIndex(beat: HeroBeat): number {
  return (beat.design + 1) % HERO_DESIGNS.length;
}

export function heroDesign(index: number): HeroDesign {
  return HERO_DESIGNS[index % HERO_DESIGNS.length] ?? COFFEE_DESIGN;
}

export function typedSlice(
  text: string,
  count: number,
): readonly [string, string] {
  const safe = Math.max(0, Math.min(count, text.length));
  return [text.slice(0, safe), text.slice(safe)];
}
