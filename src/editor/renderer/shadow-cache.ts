import type { RenderNode } from "../core/scene";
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
  sprites: Readonly<Record<string, ShadowSprite>>;
  generation: number;
}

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

export function createShadowCache(): ShadowCache {
  const cell: { current: CacheCell } = {
    current: { sprites: {}, generation: 0 },
  };

  const get = (node: RenderNode, scale: number): ShadowSprite | null => {
    const sprite = Object.hasOwn(cell.current.sprites, node.id)
      ? cell.current.sprites[node.id]
      : undefined;
    if (sprite === undefined) return null;
    return hasSameShadowLook(sprite.node, node) && sprite.scale === scale
      ? sprite
      : null;
  };

  const put = (node: RenderNode, scale: number, canvas: Surface) => {
    const sprite: ShadowSprite = {
      node,
      scale,
      canvas,
      lastUsed: cell.current.generation,
    };
    const previous = Object.hasOwn(cell.current.sprites, node.id)
      ? cell.current.sprites[node.id]
      : undefined;
    if (previous !== undefined) releaseSurface(previous.canvas);
    cell.current = {
      ...cell.current,
      sprites: { ...cell.current.sprites, [node.id]: sprite },
    };
    return sprite;
  };

  const touch = (nodeIds: readonly string[]) => {
    cell.current = {
      ...cell.current,
      sprites: {
        ...cell.current.sprites,
        ...Object.fromEntries(
          nodeIds.flatMap((id) => {
            const sprite = Object.hasOwn(cell.current.sprites, id)
              ? cell.current.sprites[id]
              : undefined;
            return sprite === undefined
              ? []
              : [[id, { ...sprite, lastUsed: cell.current.generation }]];
          }),
        ),
      },
    };
  };

  const endFrame = () => {
    cell.current = { ...cell.current, generation: cell.current.generation + 1 };
    const entries = Object.entries(cell.current.sprites);
    const total = entries.reduce(
      (sum, [, sprite]) => sum + spriteBytes(sprite),
      0,
    );
    if (total <= MAX_BYTES) return;
    const kept = entries
      .toSorted(([, left], [, right]) => right.lastUsed - left.lastUsed)
      .reduce<{
        readonly entries: readonly (readonly [string, ShadowSprite])[];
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
      );
    const keptIds = kept.entries.map(([id]) => id);
    entries
      .filter(([id]) => !keptIds.includes(id))
      .forEach(([, sprite]) => releaseSurface(sprite.canvas));
    cell.current = {
      ...cell.current,
      sprites: Object.fromEntries(kept.entries),
    };
  };

  const clear = () => {
    Object.values(cell.current.sprites).forEach((sprite) =>
      releaseSurface(sprite.canvas),
    );
    cell.current = { ...cell.current, sprites: {} };
  };

  return { get, put, touch, endFrame, clear };
}
