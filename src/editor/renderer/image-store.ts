export type ImageEntry =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly bitmap: ImageBitmap }
  | { readonly kind: "error" };

export interface ImageStore {
  readonly request: (src: string) => ImageEntry;
  readonly peek: (key: string) => ImageEntry | null;
  readonly put: (key: string, bitmap: ImageBitmap | null) => void;
  readonly dispose: () => void;
}

interface StoreCell {
  entries: Readonly<Record<string, ImageEntry>>;
}

async function fetchBitmap(src: string): Promise<ImageBitmap | null> {
  try {
    const response = await fetch(src, { mode: "cors" });
    if (!response.ok) return null;
    return await createImageBitmap(await response.blob());
  } catch {
    return null;
  }
}

export function createImageStore(onChange: (key: string) => void): ImageStore {
  // Único punto mutable del almacén: las imágenes por clave.
  const cell: StoreCell = { entries: {} };

  const peek = (key: string): ImageEntry | null =>
    Object.hasOwn(cell.entries, key) ? cell.entries[key] : null;

  const put = (key: string, bitmap: ImageBitmap | null) => {
    const entry: ImageEntry =
      bitmap === null ? { kind: "error" } : { kind: "ready", bitmap };
    cell.entries = { ...cell.entries, [key]: entry };
    onChange(key);
  };

  const request = (src: string): ImageEntry => {
    const known = peek(src);
    if (known !== null) return known;
    const loading: ImageEntry = { kind: "loading" };
    cell.entries = { ...cell.entries, [src]: loading };
    if (src === "") {
      put(src, null);
      return loading;
    }
    fetchBitmap(src).then((bitmap) => put(src, bitmap));
    return loading;
  };

  const dispose = () => {
    Object.values(cell.entries).forEach((entry) => {
      if (entry.kind === "ready") entry.bitmap.close();
    });
    cell.entries = {};
  };

  return { request, peek, put, dispose };
}
