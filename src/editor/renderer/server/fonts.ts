import { join } from "node:path";
import { GlobalFonts } from "@napi-rs/canvas";
import { FONT_SOURCES } from "../fonts";

const PUBLIC_DIR = "public";

export function registerServerFonts(): readonly string[] {
  return FONT_SOURCES.filter(
    (source) => !GlobalFonts.has(source.family),
  ).flatMap((source) => {
    const path = join(process.cwd(), PUBLIC_DIR, source.url);
    const key = GlobalFonts.registerFromPath(path, source.family);
    return key === null ? [source.family] : [];
  });
}
