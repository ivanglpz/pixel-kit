import { getNode, type PageState, type StoredNode } from "../document";
import { DEFAULT_NODE_PROPS } from "../factory";
import type { NodeProps, NodeTree } from "../types";
import { instanceChildId, joinPath } from "./address";
import {
  componentNode,
  findComponent,
  type ComponentIndex,
} from "./index-components";
import { mergeOverrides, rebaseOverrides } from "./overrides";
import { resolveInstance, type ResolvedInstance } from "./resolve-instance";
import type { InstanceRef } from "./types";

interface MaterializeInput {
  readonly page: PageState;
  readonly componentPage: PageState;
  readonly resolved: ResolvedInstance;
  readonly instance: StoredNode;
  readonly idMap: Readonly<Record<string, string>>;
}

function mappedId(input: MaterializeInput, path: string): string | null {
  if (path === "") return input.instance.id;
  const virtualId = instanceChildId(input.instance.id, path);
  return Object.hasOwn(input.idMap, virtualId)
    ? (input.idMap[virtualId] ?? null)
    : null;
}

function nestedPlacement(
  input: MaterializeInput,
  source: StoredNode,
  virtualId: string,
): NodeProps {
  const resolvedNode = Object.hasOwn(input.resolved.nodes, virtualId)
    ? (input.resolved.nodes[virtualId] ?? null)
    : null;
  if (resolvedNode === null) return source.props;
  return {
    ...source.props,
    x: resolvedNode.props.x,
    y: resolvedNode.props.y,
    width: resolvedNode.props.width,
    height: resolvedNode.props.height,
  };
}

function nestedRef(
  input: MaterializeInput,
  source: StoredNode,
  path: string,
): InstanceRef | null {
  const outer =
    input.instance.props.instance === null
      ? []
      : rebaseOverrides(input.instance.props.instance.overrides, path);
  const inner = source.props.instance;
  return inner === null
    ? null
    : {
        componentId: inner.componentId,
        overrides: mergeOverrides(inner.overrides, outer, []),
      };
}

function nestedInstance(
  input: MaterializeInput,
  source: StoredNode,
  path: string,
  id: string,
): NodeTree {
  const virtualId = instanceChildId(input.instance.id, path);
  return {
    id,
    kind: "INSTANCE",
    parentId: null,
    children: [],
    props: {
      ...nestedPlacement(input, source, virtualId),
      component: null,
      instance: nestedRef(input, source, path),
    },
  };
}

function materializeNode(
  input: MaterializeInput,
  source: StoredNode,
  path: string,
): NodeTree | null {
  const id = mappedId(input, path);
  if (id === null) return null;
  if (path !== "" && source.kind === "INSTANCE") {
    return nestedInstance(input, source, path, id);
  }
  const virtualId = instanceChildId(input.instance.id, path);
  const resolvedNode = Object.hasOwn(input.resolved.nodes, virtualId)
    ? input.resolved.nodes[virtualId]
    : undefined;
  if (resolvedNode === undefined) return null;
  const children = source.children.flatMap((childId) => {
    const child = getNode(input.componentPage, childId);
    if (child === null) return [];
    const tree = materializeNode(input, child, joinPath(path, childId));
    return tree === null ? [] : [tree];
  });
  return {
    id,
    kind: source.kind,
    parentId: null,
    props: {
      ...resolvedNode.props,
      component: null,
      instance: null,
    },
    children,
  };
}

function emptyFrame(instance: StoredNode): NodeTree {
  const props = instance.props;
  return {
    id: instance.id,
    kind: "FRAME",
    parentId: instance.parentId,
    children: [],
    props: {
      ...DEFAULT_NODE_PROPS,
      label: props.label,
      x: props.x,
      y: props.y,
      rotation: props.rotation,
      width: props.width,
      height: props.height,
      visible: props.visible,
      isLocked: props.isLocked,
      fillContainerWidth: props.fillContainerWidth,
      fillContainerHeight: props.fillContainerHeight,
    },
  };
}

export function materializeInstance(
  index: ComponentIndex,
  page: PageState,
  instance: StoredNode,
  idMap: Readonly<Record<string, string>>,
): NodeTree | null {
  const resolved = resolveInstance(index, page, instance);
  const entry =
    resolved.componentId === null
      ? null
      : findComponent(index, resolved.componentId);
  const source = entry === null ? null : componentNode(index, entry);
  if (resolved.status !== "ok" || entry === null || source === null) {
    return emptyFrame(instance);
  }
  const componentPage = index.pages[entry.pageId];
  if (componentPage === undefined) return emptyFrame(instance);
  const tree = materializeNode(
    {
      page,
      componentPage,
      resolved,
      instance,
      idMap,
    },
    source,
    "",
  );
  return tree === null ? null : { ...tree, parentId: instance.parentId };
}

export function materializeIds(resolved: ResolvedInstance): readonly string[] {
  return Object.keys(resolved.nodes).filter((id) => id !== resolved.rootId);
}
