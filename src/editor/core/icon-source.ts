const SVG_DATA_PREFIX = "data:image/svg+xml;charset=utf-8,";
const FALLBACK_STROKE = "#000000";

function decodeSvg(source: string): string | null {
  try {
    return decodeURIComponent(source.slice(SVG_DATA_PREFIX.length));
  } catch {
    return null;
  }
}

export function recolorIconSource(
  source: string,
  strokeColor: string,
  strokeWidth: number,
): string {
  if (!source.startsWith(SVG_DATA_PREFIX)) return source;
  const svg = decodeSvg(source);
  if (svg === null) return source;
  const recolored = svg
    .replace(/stroke-width="[^"]*"/g, `stroke-width="${strokeWidth}"`)
    .replace(
      /stroke="currentColor"/g,
      `stroke="${strokeColor || FALLBACK_STROKE}"`,
    );
  return SVG_DATA_PREFIX + encodeURIComponent(recolored);
}
