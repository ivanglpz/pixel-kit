interface FontSource {
  readonly family: string;
  readonly url: string;
}

const FONT_SOURCES: readonly FontSource[] = [
  { family: "Roboto", url: "/fonts/Roboto.ttf" },
  { family: "Open Sans", url: "/fonts/OpenSans.ttf" },
];

async function loadFont(fonts: FontFaceSet, source: FontSource) {
  const face = new FontFace(source.family, `url(${source.url})`, {
    weight: "100 900",
  });
  await face.load();
  fonts.add(face);
}

function fontSetOf(): FontFaceSet | null {
  if (typeof document !== "undefined") return document.fonts;
  if ("fonts" in self && self.fonts instanceof FontFaceSet) return self.fonts;
  return null;
}

async function loadAllFonts(): Promise<void> {
  const fonts = fontSetOf();
  if (fonts === null) return;
  await Promise.allSettled(
    FONT_SOURCES.map((source) => loadFont(fonts, source)),
  );
}

// Único punto mutable del módulo: la carga de fuentes, compartida por todos los renderers del worker.
const loading: { promise: Promise<void> | null } = { promise: null };

export function loadFonts(): Promise<void> {
  if (loading.promise !== null) return loading.promise;
  const promise = loadAllFonts();
  loading.promise = promise;
  return promise;
}
