import type { ComponentIndex } from "../components/index-components";
import type { PageState } from "../document";
import { cssFontWeight } from "../fonts/resolve-font";
import type { Matrix } from "../matrix";
import { buildScene, type RenderNode, type Scene } from "../scene";
import { px, safeColor, safeComponentName } from "./format";
import { nodeMarkup } from "./nodes";
import { printHtml, printReact } from "./print";
import type {
  CodeExport,
  CodeExportOptions,
  CodeFont,
  Declaration,
  Markup,
} from "./types";

export { CODE_FORMATS } from "./types";
export type { CodeExport, CodeExportOptions, CodeFormat } from "./types";
export { DEFAULT_COMPONENT_NAME, safeComponentName } from "./format";

interface Box {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

function cornersOf(node: RenderNode): readonly (readonly [number, number])[] {
  const [a, b, c, d, e, f]: Matrix = node.world;
  return [
    [0, 0],
    [node.width, 0],
    [0, node.height],
    [node.width, node.height],
  ].map(([x = 0, y = 0]) => [a * x + c * y + e, b * x + d * y + f] as const);
}

function boxOf(nodes: readonly RenderNode[]): Box {
  const corners = nodes.flatMap(cornersOf);
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

function descendantIds(scene: Scene, id: string): readonly string[] {
  const node = Object.hasOwn(scene.nodes, id) ? scene.nodes[id] : undefined;
  return node === undefined
    ? []
    : [id, ...node.children.flatMap((child) => descendantIds(scene, child))];
}

function topLevelIds(scene: Scene, ids: readonly string[]): readonly string[] {
  const present = ids.filter(
    (id, index) => Object.hasOwn(scene.nodes, id) && ids.indexOf(id) === index,
  );
  const covered = new Set(
    present.flatMap((id) => descendantIds(scene, id).slice(1)),
  );
  return present.filter((id) => !covered.has(id));
}

function wrapperMarkup(
  scene: Scene,
  ids: readonly string[],
  isPage: boolean,
): Markup | null {
  const nodes = ids.flatMap((id) => {
    const node = Object.hasOwn(scene.nodes, id) ? scene.nodes[id] : undefined;
    return node === undefined ? [] : [node];
  });
  if (nodes.length === 0) return null;
  const box = boxOf(nodes);
  const background = isPage ? safeColor(scene.background) : null;
  const children = nodes.flatMap((node) => {
    const markup = nodeMarkup(scene, node.id, {
      kind: "absolute",
      left: node.world[4] - box.minX,
      top: node.world[5] - box.minY,
    });
    return markup === null ? [] : [markup];
  });
  const declarations: readonly Declaration[] = [
    ["position", "relative"],
    ["width", px(box.maxX - box.minX)],
    ["height", px(box.maxY - box.minY)],
    ...(background === null
      ? []
      : ([["background-color", background]] as const)),
  ];
  return {
    tag: "div",
    attributes: [["data-layer", isPage ? "Page" : "Selection"]],
    declarations,
    body: { kind: "children", children },
    warnings: [],
  };
}

function rootMarkup(
  scene: Scene,
  ids: readonly string[],
  isPage: boolean,
): Markup | null {
  const [only] = ids;
  if (ids.length === 1 && only !== undefined && !isPage) {
    return nodeMarkup(scene, only, { kind: "flow", left: 0, top: 0 });
  }
  return wrapperMarkup(scene, ids, isPage);
}

function flattenWarnings(markup: Markup): readonly string[] {
  return [
    ...markup.warnings,
    ...(markup.body.kind === "children"
      ? markup.body.children.flatMap(flattenWarnings)
      : []),
  ];
}

function countLayers(scene: Scene, ids: readonly string[]): number {
  return ids.flatMap((id) => descendantIds(scene, id)).length;
}

function fontsOf(scene: Scene, ids: readonly string[]): readonly CodeFont[] {
  const entries = ids
    .flatMap((id) => descendantIds(scene, id))
    .flatMap((id) => {
      const node = Object.hasOwn(scene.nodes, id) ? scene.nodes[id] : undefined;
      return node !== undefined && node.kind === "TEXT"
        ? [
            {
              family: node.fontFamily,
              weight: cssFontWeight(node.fontFamily, node.fontWeight),
            },
          ]
        : [];
    });
  const families = [...new Set(entries.map((entry) => entry.family))].sort();
  return families.map((family) => ({
    family,
    weights: [
      ...new Set(
        entries
          .filter((entry) => entry.family === family)
          .map((entry) => entry.weight),
      ),
    ].sort((first, second) => first - second),
  }));
}

export function exportCode(
  scene: Scene,
  options: CodeExportOptions,
): CodeExport | null {
  const isPage = options.rootIds === null;
  const ids = topLevelIds(scene, options.rootIds ?? scene.rootIds);
  const markup = rootMarkup(scene, ids, isPage);
  if (markup === null) return null;
  const code =
    options.format === "react"
      ? printReact(markup, safeComponentName(options.componentName))
      : printHtml(markup);
  return {
    code,
    format: options.format,
    layerCount: countLayers(scene, ids),
    fonts: fontsOf(scene, ids),
    warnings: [...new Set(flattenWarnings(markup))],
    missingIds: (options.rootIds ?? []).filter(
      (id) => !Object.hasOwn(scene.nodes, id),
    ),
  };
}

export function exportPageCode(
  page: PageState,
  components: ComponentIndex,
  options: CodeExportOptions,
): CodeExport | null {
  return exportCode(buildScene(page, null, components), options);
}
