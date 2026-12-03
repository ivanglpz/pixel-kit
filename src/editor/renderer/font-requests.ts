import type { FontFaceRequest } from "../core/fonts/types";
import type { RenderNode } from "../core/scene";
import { createCell } from "./cell";
import { fontSourcesOf } from "./export-sources";
import { fontFaceKey, loadFontFaces } from "./fonts";

export interface FontRequester {
  readonly requestFaces: (requests: readonly FontFaceRequest[]) => void;
  readonly requestNodes: (nodes: readonly RenderNode[]) => void;
  readonly stop: () => void;
}

type Requested = Readonly<Record<string, true>>;

export function waitForFonts(
  faces: readonly FontFaceRequest[],
  timeoutMs: number,
): Promise<void> {
  if (faces.length === 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const timer = self.setTimeout(resolve, timeoutMs);
    void loadFontFaces(faces).then(() => {
      self.clearTimeout(timer);
      resolve();
    });
  });
}

export function createFontRequester(onLoaded: () => void): FontRequester {
  const requested = createCell<Requested>({});
  const stopped = createCell(false);

  const forget = (faces: readonly FontFaceRequest[]) => {
    const failed = new Set(faces.map(fontFaceKey));
    requested.update((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([key]) => !failed.has(key)),
      ),
    );
  };

  const requestFaces = (requests: readonly FontFaceRequest[]) => {
    const faces = requests.filter(
      (face) => !Object.hasOwn(requested.get(), fontFaceKey(face)),
    );
    if (faces.length === 0) return;
    requested.update((current) => ({
      ...current,
      ...Object.fromEntries(
        faces.map((face): [string, true] => [fontFaceKey(face), true]),
      ),
    }));
    void loadFontFaces(faces).then((failed) => {
      if (stopped.get()) return;
      forget(failed);
      if (failed.length === faces.length) return;
      onLoaded();
    });
  };

  return {
    requestFaces,
    requestNodes: (nodes) => requestFaces(fontSourcesOf(nodes).fontFaces),
    stop: () => stopped.update(() => true),
  };
}
