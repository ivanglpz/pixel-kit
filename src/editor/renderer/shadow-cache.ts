import type { RenderNode } from "../core/scene";
import { createCell, type Cell } from "./cell";
import { releaseSurface, type Surface } from "./surface";

export interface ShadowSprite {
  readonly node: RenderNode;
  readonly scale: number;
  readonly canvas: Surface;
  readonly lastUsed: number;
}

export interface ShadowCache {
  readonly get: (node: RenderNode, scale: number) => ShadowSprite | null;
  readonly put: (
    node: RenderNode,
    scale: number,
    canvas: Surface,
  ) => ShadowSprite;
  readonly touch: (nodeIds: readonly string[]) => void;
  readonly endFrame: () => void;
  readonly clear: () => void;
}

interface CacheCell {
  readonly sprites: Readonly<Record<string, ShadowSprite>>;
  readonly generation: number;
}

type CacheRef = Cell<CacheCell>;

type SpriteEntry = readonly [string, ShadowSprite];

const MAX_BYTES = 64 * 1024 * 1024;
const BYTES_PER_PIXEL = 4;

function isEqualValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (
    typeof left !== "object" ||
    typeof right !== "object" ||
    left === null ||
    right === null
  ) {
    return false;
  }
  const leftEntries = Object.entries(left);
  if (leftEntries.length !== Object.keys(right).length) return false;
  return leftEntries.every(
    ([key, value]) =>
      Object.hasOwn(right, key) &&
      isEqualValue(value, Object.getOwnPropertyDescriptor(right, key)?.value),
  );
}

function withoutTranslation(node: RenderNode) {
  const [a, b, c, d] = node.world;
  return { ...node, world: [a, b, c, d], children: [] };
}

function hasSameShadowLook(left: RenderNode, right: RenderNode): boolean {
  if (left === right) return true;
  return isEqualValue(withoutTranslation(left), withoutTranslation(right));
}

function spriteBytes(sprite: ShadowSprite): number {
  return sprite.canvas.width * sprite.canvas.height * BYTES_PER_PIXEL;
}

function spriteOf(ref: CacheRef, id: string): ShadowSprite | undefined {
  const { sprites } = ref.get();
  return Object.hasOwn(sprites, id) ? sprites[id] : undefined;
}

function getSprite(
  ref: CacheRef,
  node: RenderNode,
  scale: number,
): ShadowSprite | null {
  const sprite = spriteOf(ref, node.id);
  if (sprite === undefined) return null;
  return hasSameShadowLook(sprite.node, node) && sprite.scale === scale
    ? sprite
    : null;
}

function putSprite(
  ref: CacheRef,
  node: RenderNode,
  scale: number,
  canvas: Surface,
): ShadowSprite {
  const sprite: ShadowSprite = {
    node,
    scale,
    canvas,
    lastUsed: ref.get().generation,
  };
  const previous = spriteOf(ref, node.id);
  if (previous !== undefined) releaseSurface(previous.canvas);
  ref.update((current) => ({
    ...current,
    sprites: { ...current.sprites, [node.id]: sprite },
  }));
  return sprite;
}

function touchSprites(ref: CacheRef, nodeIds: readonly string[]) {
  ref.update((current) => ({
    ...current,
    sprites: {
      ...current.sprites,
      ...Object.fromEntries(
        nodeIds.flatMap((id) => {
          const sprite = spriteOf(ref, id);
          return sprite === undefined
            ? []
            : [[id, { ...sprite, lastUsed: current.generation }]];
        }),
      ),
    },
  }));
}

function keptWithinBudget(entries: readonly SpriteEntry[]) {
  return entries
    .toSorted(([, left], [, right]) => right.lastUsed - left.lastUsed)
    .reduce<{
      readonly entries: readonly SpriteEntry[];
      readonly bytes: number;
    }>(
      (state, entry) =>
        state.bytes + spriteBytes(entry[1]) > MAX_BYTES
          ? state
          : {
              entries: [...state.entries, entry],
              bytes: state.bytes + spriteBytes(entry[1]),
            },
      { entries: [], bytes: 0 },
    ).entries;
}

function endSpriteFrame(ref: CacheRef) {
  ref.update((current) => ({ ...current, generation: current.generation + 1 }));
  const entries = Object.entries(ref.get().sprites);
  const total = entries.reduce(
    (sum, [, sprite]) => sum + spriteBytes(sprite),
    0,
  );
  if (total <= MAX_BYTES) return;
  const kept = keptWithinBudget(entries);
  const keptIds = kept.map(([id]) => id);
  entries
    .filter(([id]) => !keptIds.includes(id))
    .forEach(([, sprite]) => releaseSurface(sprite.canvas));
  ref.update((current) => ({
    ...current,
    sprites: Object.fromEntries(kept),
  }));
}

function clearSprites(ref: CacheRef) {
  Object.values(ref.get().sprites).forEach((sprite) =>
    releaseSurface(sprite.canvas),
  );
  ref.update((current) => ({ ...current, sprites: {} }));
}

export function createShadowCache(): ShadowCache {
  const ref = createCell<CacheCell>({ sprites: {}, generation: 0 });
  return {
    get: (node, scale) => getSprite(ref, node, scale),
    put: (node, scale, canvas) => putSprite(ref, node, scale, canvas),
    touch: (nodeIds) => touchSprites(ref, nodeIds),
    endFrame: () => endSpriteFrame(ref),
    clear: () => clearSprites(ref),
  };
}
