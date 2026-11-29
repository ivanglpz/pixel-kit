export type ShowcaseKind =
  | "mobileApp"
  | "website"
  | "store"
  | "dashboard"
  | "guide";

export interface ShowcaseDesign {
  readonly slug: string;
  readonly title: string;
  readonly kind: ShowcaseKind;
  readonly width: number;
  readonly height: number;
}

export const SHOWCASE_KIND_LABELS = {
  mobileApp: "Mobile app",
  website: "Website",
  store: "Online store",
  dashboard: "Dashboard",
  guide: "Product guide",
} as const satisfies Record<ShowcaseKind, string>;

export const SHOWCASE_DESIGNS = [
  {
    slug: "field-guide",
    title: "Pixel Kit — Field Guide",
    kind: "guide",
    width: 803,
    height: 1600,
  },
  {
    slug: "metricly",
    title: "Metricly — SaaS Analytics",
    kind: "dashboard",
    width: 1440,
    height: 960,
  },
  {
    slug: "neo",
    title: "Neo — Mobile Banking",
    kind: "mobileApp",
    width: 1440,
    height: 748,
  },
  {
    slug: "blunt-studio",
    title: "BLUNT® Studio",
    kind: "website",
    width: 1440,
    height: 1460,
  },
  {
    slug: "wander",
    title: "Wander — Travel App",
    kind: "mobileApp",
    width: 1440,
    height: 993,
  },
  {
    slug: "kicks",
    title: "KICKS — Sneaker Store",
    kind: "store",
    width: 1440,
    height: 1330,
  },
  {
    slug: "violet-bloom",
    title: "Violet Bloom — Music App",
    kind: "mobileApp",
    width: 1440,
    height: 654,
  },
  {
    slug: "stride",
    title: "Stride — Fitness App",
    kind: "mobileApp",
    width: 1040,
    height: 1124,
  },
  {
    slug: "kawaii-heart-cafe",
    title: "Kawaii Heart Café",
    kind: "website",
    width: 1440,
    height: 763,
  },
  {
    slug: "saffron",
    title: "Saffron — Recipes",
    kind: "website",
    width: 1313,
    height: 1600,
  },
  {
    slug: "cafe-aurora",
    title: "Café Aurora",
    kind: "website",
    width: 1440,
    height: 1224,
  },
  {
    slug: "brasa-cafe",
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

export function showcaseAlt(design: ShowcaseDesign): string {
  return `${design.title}: ${SHOWCASE_KIND_LABELS[design.kind].toLowerCase()} designed by AI in Pixel Kit`;
}

export function findShowcaseDesign(slug: ShowcaseSlug): ShowcaseDesign {
  const design = SHOWCASE_DESIGNS.find(
    (item: ShowcaseDesign) => item.slug === slug,
  );
  if (!design) throw new Error(`Unknown showcase design: ${slug}`);
  return design;
}
