export type ShowcaseKind =
  | "mobileApp"
  | "website"
  | "store"
  | "dashboard"
  | "guide";

export interface ShowcaseDesign {
  readonly slug: string;
  readonly projectId: string | null;
  readonly title: string;
  readonly kind: ShowcaseKind;
  readonly width: number;
  readonly height: number;
}

export const SHOWCASE_DESIGNS = [
  {
    slug: "field-guide",
    projectId: null,
    title: "Pixel Kit — Field Guide",
    kind: "guide",
    width: 803,
    height: 1600,
  },
  {
    slug: "metricly",
    projectId: "69692d16552a34809536cb68",
    title: "Metricly — SaaS Analytics",
    kind: "dashboard",
    width: 1440,
    height: 960,
  },
  {
    slug: "neo",
    projectId: "697f70da6ea6d9255d26f1e0",
    title: "Neo — Mobile Banking",
    kind: "mobileApp",
    width: 1440,
    height: 748,
  },
  {
    slug: "blunt-studio",
    projectId: "6b0b518d5493441cdec63551",
    title: "BLUNT® Studio",
    kind: "website",
    width: 1440,
    height: 1460,
  },
  {
    slug: "wander",
    projectId: "6b0afcc4abf77f7e357bb53d",
    title: "Wander — Travel App",
    kind: "mobileApp",
    width: 1440,
    height: 993,
  },
  {
    slug: "kicks",
    projectId: "6b0b4968d73c4bdf9060caf9",
    title: "KICKS — Sneaker Store",
    kind: "store",
    width: 1440,
    height: 1330,
  },
  {
    slug: "violet-bloom",
    projectId: "697d728f99b6b0d0cc70a306",
    title: "Violet Bloom — Music App",
    kind: "mobileApp",
    width: 1440,
    height: 654,
  },
  {
    slug: "stride",
    projectId: "6b0b51d85493441cdec635af",
    title: "Stride — Fitness App",
    kind: "mobileApp",
    width: 1040,
    height: 1124,
  },
  {
    slug: "kawaii-heart-cafe",
    projectId: "6b0bc0d77ab46e1986c0edf9",
    title: "Kawaii Heart Café",
    kind: "website",
    width: 1440,
    height: 763,
  },
  {
    slug: "saffron",
    projectId: null,
    title: "Saffron — Recipes",
    kind: "website",
    width: 1313,
    height: 1600,
  },
  {
    slug: "cafe-aurora",
    projectId: null,
    title: "Café Aurora",
    kind: "website",
    width: 1440,
    height: 1224,
  },
  {
    slug: "brasa-cafe",
    projectId: null,
    title: "Brasa Café",
    kind: "website",
    width: 1440,
    height: 1226,
  },
] as const satisfies readonly ShowcaseDesign[];

export type ShowcaseSlug = (typeof SHOWCASE_DESIGNS)[number]["slug"];

export function showcaseImageSrc(slug: string): string {
  return `/showcase/${slug}.webp`;
}

export function findShowcaseDesign(slug: ShowcaseSlug): ShowcaseDesign {
  const design = SHOWCASE_DESIGNS.find(
    (item: ShowcaseDesign) => item.slug === slug,
  );
  if (!design) throw new Error(`Unknown showcase design: ${slug}`);
  return design;
}

export type RemixableShowcaseDesign = ShowcaseDesign & {
  readonly projectId: string;
};

export const ONBOARDING_TEMPLATE_COUNT = 4;

function isRemixable(
  design: ShowcaseDesign,
): design is RemixableShowcaseDesign {
  return design.projectId !== null;
}

export function pickOnboardingTemplates(
  designs: readonly ShowcaseDesign[],
  count: number,
): readonly RemixableShowcaseDesign[] {
  return designs.filter(isRemixable).slice(0, count);
}
