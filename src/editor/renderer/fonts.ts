import { findFontEntry } from "../core/fonts/font-entry";
import { fontFileUrl } from "../core/fonts/resolve-font";
import type { FontFaceRequest } from "../core/fonts/types";
import { reportError } from "@/utils/report-error";

interface LoadingState {
  readonly faces: Readonly<Record<string, Promise<void>>>;
  readonly loaded: ReadonlySet<string>;
}

const loading: { current: LoadingState } = {
  current: { faces: {}, loaded: new Set() },
};

export function fontFaceKey(request: FontFaceRequest): string {
  return `${request.family}:${request.weight}`;
}

function fontSetOf(): FontFaceSet | null {
  if (typeof document !== "undefined") return document.fonts;
  if ("fonts" in self && self.fonts instanceof FontFaceSet) return self.fonts;
  return null;
}

function absoluteFontUrl(path: string): string {
  return new URL(path, self.location.origin).href;
}

async function addFontFace(request: FontFaceRequest): Promise<void> {
  const fonts = fontSetOf();
  if (fonts === null) throw new Error("FontFaceSet is unavailable");
  const entry = findFontEntry(request.family);
  if (entry === null) {
    throw new Error(`Font ${request.family} is not in the catalog`);
  }
  const face = new FontFace(
    request.family,
    `url("${absoluteFontUrl(fontFileUrl(entry, request.weight))}")`,
    { weight: String(request.weight) },
  );
  await face.load();
  fonts.add(face);
}

function forget(key: string) {
  loading.current = {
    ...loading.current,
    faces: Object.fromEntries(
      Object.entries(loading.current.faces).filter(
        ([candidate]) => candidate !== key,
      ),
    ),
  };
}

export function loadFontFace(request: FontFaceRequest): Promise<void> {
  const key = fontFaceKey(request);
  const pending = Object.hasOwn(loading.current.faces, key)
    ? loading.current.faces[key]
    : undefined;
  if (pending !== undefined) return pending;
  const promise = addFontFace(request).then(
    () => {
      loading.current = {
        ...loading.current,
        loaded: new Set([...loading.current.loaded, key]),
      };
    },
    (error: unknown) => {
      forget(key);
      throw error;
    },
  );
  loading.current = {
    ...loading.current,
    faces: { ...loading.current.faces, [key]: promise },
  };
  return promise;
}

export function isFontFaceLoaded(request: FontFaceRequest): boolean {
  return loading.current.loaded.has(fontFaceKey(request));
}

export function isFontUsable(family: string, weight: number): boolean {
  if (findFontEntry(family) === null) return true;
  return loading.current.loaded.has(fontFaceKey({ family, weight }));
}

export async function loadFontFaces(
  requests: readonly FontFaceRequest[],
): Promise<readonly FontFaceRequest[]> {
  const results = await Promise.allSettled(requests.map(loadFontFace));
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      reportError("Font face failed to load", requests[index], result.reason);
    }
  });
  return requests.filter((_, index) => results[index]?.status === "rejected");
}
