export interface DeletionNode {
  readonly kind: string;
  readonly props: { readonly label: string };
  readonly children: readonly string[];
}

export interface DeletionPage {
  readonly nodes: Readonly<Record<string, DeletionNode>>;
}

export interface DeletionOperation {
  readonly kind: string;
  readonly targets?: readonly string[];
}

export interface DeletedLayer {
  readonly id: string;
  readonly kind: string;
  readonly name: string;
  readonly nestedLayers: number;
}

export interface DeletionPreview {
  readonly layers: readonly DeletedLayer[];
  readonly unknownIds: readonly string[];
  readonly totalLayers: number;
}

const REF_MARK = "$";
const MAX_LISTED_LAYERS = 50;

function unique(values: readonly string[]): readonly string[] {
  return values.filter((value, index) => values.indexOf(value) === index);
}

export function existingDeleteTargets(
  operations: readonly DeletionOperation[],
): readonly string[] {
  const targets = operations.flatMap((operation) =>
    operation.kind === "delete" && operation.targets !== undefined
      ? operation.targets
      : [],
  );
  return unique(targets.filter((target) => !target.startsWith(REF_MARK)));
}

function subtreeIds(
  nodes: DeletionPage["nodes"],
  id: string,
  depth: number,
): readonly string[] {
  const node = Object.hasOwn(nodes, id) ? nodes[id] : undefined;
  if (node === undefined || depth <= 0) return [id];
  return [
    id,
    ...node.children.flatMap((child) => subtreeIds(nodes, child, depth - 1)),
  ];
}

const MAX_TREE_DEPTH = 64;

export function describeDeletion(
  page: DeletionPage,
  targets: readonly string[],
): DeletionPreview {
  const known = targets.filter((target) => Object.hasOwn(page.nodes, target));
  const unknownIds = targets.filter((target) => !known.includes(target));
  const subtrees = known.map((target) =>
    subtreeIds(page.nodes, target, MAX_TREE_DEPTH),
  );
  const layers = known.flatMap((target, index) => {
    const node = page.nodes[target];
    const subtree = subtrees[index];
    if (node === undefined || subtree === undefined) return [];
    return [
      {
        id: target,
        kind: node.kind,
        name: node.props.label,
        nestedLayers: subtree.length - 1,
      },
    ];
  });
  return {
    layers: layers.slice(0, MAX_LISTED_LAYERS),
    unknownIds: unknownIds.slice(0, MAX_LISTED_LAYERS),
    totalLayers: unique(subtrees.flat()).length,
  };
}

export function deletionState(
  rev: number,
  pageId: string,
  targets: readonly string[],
): string {
  return `${rev}:${pageId}:${targets.toSorted().join(",")}`;
}
