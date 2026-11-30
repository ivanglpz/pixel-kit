import type { Route } from "next";

export const DOCS_PATH: Route = "/docs";

export const CLIPS_PATH: Route = "/docs/clips";

export const TUTORIAL_SLUGS = [
  "getting-started",
  "organizations",
  "projects",
  "editor",
  "sharing",
  "mcp",
  "self-hosting",
] as const;

export type TutorialSlug = (typeof TUTORIAL_SLUGS)[number];

export type ArticleTutorialSlug = Exclude<TutorialSlug, "mcp">;

export const ARTICLE_TUTORIAL_SLUGS: readonly ArticleTutorialSlug[] =
  TUTORIAL_SLUGS.filter((slug): slug is ArticleTutorialSlug => slug !== "mcp");

export const TUTORIAL_STEP_IDS = [
  "one",
  "two",
  "three",
  "four",
  "five",
] as const;

const REPOSITORY_URL = "https://github.com/ivanglpz/pixel-kit";

export const SELF_HOSTING_GUIDE_URL = `${REPOSITORY_URL}/blob/main/SELF_HOSTING.md`;

export const ISSUES_URL = `${REPOSITORY_URL}/issues`;

export function tutorialPath(slug: TutorialSlug): Route {
  return `/docs/${slug}` as Route;
}

export function isArticleTutorialSlug(
  value: unknown,
): value is ArticleTutorialSlug {
  return ARTICLE_TUTORIAL_SLUGS.some((slug) => slug === value);
}

export function tutorialPosition(slug: TutorialSlug): {
  readonly index: number;
  readonly total: number;
  readonly next: TutorialSlug | null;
} {
  const position = TUTORIAL_SLUGS.indexOf(slug);
  return {
    index: position + 1,
    total: TUTORIAL_SLUGS.length,
    next: TUTORIAL_SLUGS[position + 1] ?? null,
  };
}
