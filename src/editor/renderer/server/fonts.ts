import { join } from "node:path";
import { GlobalFonts } from "@napi-rs/canvas";
import { findFontEntry } from "../../core/fonts/font-entry";
import { fontFileUrl } from "../../core/fonts/resolve-font";
import type { FontFaceRequest } from "../../core/fonts/types";

const PUBLIC_DIR = "public";

const registered: { keys: ReadonlySet<string> } = { keys: new Set() };

function registerFace(face: FontFaceRequest): boolean {
  const entry = findFontEntry(face.family);
  if (entry === null) return false;
  const path = join(process.cwd(), PUBLIC_DIR, fontFileUrl(entry, face.weight));
  const key = `${face.family}\n${path}`;
  if (registered.keys.has(key)) return true;
  if (GlobalFonts.registerFromPath(path, face.family) === null) return false;
  registered.keys = new Set([...registered.keys, key]);
  return true;
}

export function registerServerFonts(
  faces: readonly FontFaceRequest[],
): readonly FontFaceRequest[] {
  return faces.filter((face) => !registerFace(face));
}
