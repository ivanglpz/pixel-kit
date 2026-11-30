import { useEffect, useState } from "react";
import type { FontFaceRequest } from "@/editor/core/fonts/types";
import {
  fontFaceKey,
  isFontFaceLoaded,
  loadFontFace,
} from "@/editor/renderer/fonts";

export type DocumentFontStatus = "unavailable" | "loading" | "ready" | "error";

interface SettledFace {
  readonly key: string;
  readonly status: "ready" | "error";
}

function documentFontStatus(
  face: FontFaceRequest | null,
  settled: SettledFace | null,
): DocumentFontStatus {
  if (face === null) return "unavailable";
  if (isFontFaceLoaded(face)) return "ready";
  if (settled !== null && settled.key === fontFaceKey(face)) {
    return settled.status;
  }
  return "loading";
}

export function useDocumentFont(
  face: FontFaceRequest | null,
): DocumentFontStatus {
  const [settled, setSettled] = useState<SettledFace | null>(null);

  const family = face === null ? null : face.family;
  const weight = face === null ? null : face.weight;
  const status = documentFontStatus(face, settled);

  useEffect(() => {
    if (family === null || weight === null) return;
    const request: FontFaceRequest = { family, weight };
    if (isFontFaceLoaded(request)) return;
    const key = fontFaceKey(request);
    const run = { isActive: true };
    loadFontFace(request).then(
      () => {
        if (run.isActive) setSettled({ key, status: "ready" });
      },
      () => {
        if (run.isActive) setSettled({ key, status: "error" });
      },
    );
    return () => {
      run.isActive = false;
    };
  }, [family, weight]);

  return status;
}
