export type OmittedReason = "timeout" | "empty" | "too-large";

export type PageShot =
  | {
      readonly kind: "image";
      readonly pageId: string;
      readonly name: string;
      readonly base64: string;
      readonly width: number;
      readonly height: number;
      readonly warnings: readonly string[];
    }
  | {
      readonly kind: "omitted";
      readonly pageId: string;
      readonly name: string;
      readonly reason: OmittedReason;
    };

export type ImageShot = Extract<PageShot, { kind: "image" }>;
export type OmittedShot = Extract<PageShot, { kind: "omitted" }>;

export interface PackedShots {
  readonly images: readonly ImageShot[];
  readonly omitted: readonly OmittedShot[];
}

export type Timed<Value> =
  | { readonly kind: "done"; readonly value: Value }
  | { readonly kind: "timeout" };

export function packPageShots(
  shots: readonly PageShot[],
  maxChars: number,
): PackedShots {
  const result = shots.reduce<PackedShots & { readonly chars: number }>(
    (packed, shot) => {
      if (shot.kind === "omitted") {
        return { ...packed, omitted: [...packed.omitted, shot] };
      }
      const chars = packed.chars + shot.base64.length;
      return chars > maxChars
        ? {
            ...packed,
            omitted: [
              ...packed.omitted,
              {
                kind: "omitted",
                pageId: shot.pageId,
                name: shot.name,
                reason: "too-large",
              },
            ],
          }
        : { ...packed, images: [...packed.images, shot], chars };
    },
    { images: [], omitted: [], chars: 0 },
  );
  return { images: result.images, omitted: result.omitted };
}

export async function withTimeout<Value>(
  work: Promise<Value>,
  timeoutMs: number,
): Promise<Timed<Value>> {
  const signal = AbortSignal.timeout(timeoutMs);
  const expired = new Promise<Timed<Value>>((resolve) => {
    signal.addEventListener("abort", () => resolve({ kind: "timeout" }), {
      once: true,
    });
  });
  const finished = work.then(
    (value): Timed<Value> => ({ kind: "done", value }),
  );
  return Promise.race([finished, expired]);
}
