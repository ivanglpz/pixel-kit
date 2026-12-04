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
}

export interface HeroSize {
  readonly w: number;
  readonly h: number;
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
  readonly size: HeroSize;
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
    surface: "#F4EBDD",
    text: "#2B1D14",
    muted: "#7C6A5A",
    primary: "#B4491F",
    accent: "#E6B06C",
    font: "Playfair Display",
  },
  size: { w: 560, h: 372 },
  boxes: {
    headline: { x: "40", y: "136", w: "296", h: "75" },
    intro: { x: "40", y: "223", w: "250", h: "44" },
    button: { x: "40", y: "287", w: "136", h: "40" },
    cover: { x: "344", y: "76", w: "176", h: "276" },
  },
  headlineSize: "34",
  headlineWeight: "regular",
  gap: "8",
  padding: "22",
};

export const HERO_DESIGNS: readonly HeroDesign[] = [
  COFFEE_DESIGN,
  {
    id: "mobile",
    theme: {
      surface: "#12141C",
      text: "#F4F5FA",
      muted: "#9AA0B4",
      primary: "#34D399",
      accent: "#6366F1",
      font: "Space Grotesk",
    },
    size: { w: 300, h: 600 },
    boxes: {
      headline: { x: "24", y: "100", w: "252", h: "62" },
      intro: { x: "24", y: "170", w: "252", h: "22" },
      button: { x: "24", y: "206", w: "252", h: "48" },
      cover: { x: "24", y: "268", w: "252", h: "160" },
    },
    headlineSize: "28",
    headlineWeight: "regular",
    gap: "8",
    padding: "16",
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
    },
    size: { w: 600, h: 380 },
    boxes: {
      headline: { x: "32", y: "80", w: "220", h: "98" },
      intro: { x: "32", y: "192", w: "290", h: "22" },
      button: { x: "32", y: "232", w: "148", h: "40" },
      cover: { x: "356", y: "80", w: "212", h: "168" },
    },
    headlineSize: "48",
    headlineWeight: "regular",
    gap: "8",
    padding: "18",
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

export interface HeroViewport {
  readonly w: number;
  readonly h: number;
}

const FIT_WIDTH_RATIO = 0.88;

const FIT_HEIGHT_RATIO = 0.82;

const FIT_MAX_SCALE = 1.2;

export function fitScale(viewport: HeroViewport, size: HeroSize): number {
  if (size.w <= 0 || size.h <= 0) return 1;
  return Math.min(
    (viewport.w * FIT_WIDTH_RATIO) / size.w,
    (viewport.h * FIT_HEIGHT_RATIO) / size.h,
    FIT_MAX_SCALE,
  );
}
