import type { Route } from "next";

export const DOCS_PATH: Route = "/docs";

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

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);
const VIMEO_PATH_PATTERNS: ReadonlyMap<string, RegExp> = new Map([
  ["vimeo.com", /^\/(\d+)\/?$/],
  ["www.vimeo.com", /^\/(\d+)\/?$/],
  ["player.vimeo.com", /^\/video\/(\d+)\/?$/],
]);
const YOUTUBE_PATH_PREFIXES = ["/embed/", "/shorts/", "/live/"] as const;

function parseUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

function validId(id: string | null | undefined): string | null {
  return id !== null && id !== undefined && VIDEO_ID_PATTERN.test(id)
    ? id
    : null;
}

function youtubeId(url: URL): string | null {
  if (url.hostname === "youtu.be") return validId(url.pathname.slice(1));
  if (!YOUTUBE_HOSTS.has(url.hostname)) return null;
  if (url.pathname === "/watch") return validId(url.searchParams.get("v"));
  const prefix = YOUTUBE_PATH_PREFIXES.find((candidate) =>
    url.pathname.startsWith(candidate),
  );
  return prefix === undefined
    ? null
    : validId(url.pathname.slice(prefix.length).split("/")[0]);
}

function vimeoId(url: URL): string | null {
  const pattern = VIMEO_PATH_PATTERNS.get(url.hostname);
  return pattern === undefined
    ? null
    : validId(pattern.exec(url.pathname)?.[1]);
}

function loomId(url: URL): string | null {
  if (url.hostname !== "loom.com" && url.hostname !== "www.loom.com") {
    return null;
  }
  const [kind, id] = url.pathname.split("/").filter(Boolean);
  return kind === "share" || kind === "embed" ? validId(id) : null;
}

export function toVideoEmbedUrl(raw: string | undefined): string | null {
  if (raw === undefined || raw.trim() === "") return null;
  const url = parseUrl(raw);
  if (url === null) return null;

  const youtube = youtubeId(url);
  if (youtube !== null) {
    return `https://www.youtube-nocookie.com/embed/${youtube}`;
  }
  const vimeo = vimeoId(url);
  if (vimeo !== null) return `https://player.vimeo.com/video/${vimeo}`;
  const loom = loomId(url);
  return loom === null ? null : `https://www.loom.com/embed/${loom}`;
}

export const TUTORIAL_VIDEO_EMBED_URL = toVideoEmbedUrl(
  process.env.NEXT_PUBLIC_TUTORIAL_VIDEO_URL,
);
