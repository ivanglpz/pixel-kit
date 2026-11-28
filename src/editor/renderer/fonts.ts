interface FontSource {
  readonly family: string;
  readonly url: string;
}

interface FontScope {
  readonly fonts?: FontFaceSet;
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

export async function loadFonts(): Promise<void> {
  const { fonts = null } = self as unknown as FontScope;
  if (fonts === null) return;
  await Promise.allSettled(
    FONT_SOURCES.map((source) => loadFont(fonts, source)),
  );
}
