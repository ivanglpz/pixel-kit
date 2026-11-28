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

export async function loadFonts(): Promise<void> {
  if (!("fonts" in self) || !(self.fonts instanceof FontFaceSet)) return;
  const { fonts } = self;
  await Promise.allSettled(
    FONT_SOURCES.map((source) => loadFont(fonts, source)),
  );
}
