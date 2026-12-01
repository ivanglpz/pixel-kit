import type { DocumentState } from "../document";
import { schemaVersionFor } from "../migrations";
import type { NodeProps, NodeTree, PageData } from "../types";

export function usesComponents(props: NodeProps): boolean {
  return props.component !== null || props.instance !== null;
}

function treeUsesComponents(node: NodeTree): boolean {
  return usesComponents(node.props) || node.children.some(treeUsesComponents);
}

export function pagesSchemaVersion(pages: readonly PageData[]): number {
  return schemaVersionFor(
    pages.some(
      (page) => page.role !== "canvas" || page.roots.some(treeUsesComponents),
    ),
  );
}

export function propsSchemaVersion(
  props: readonly NodeProps[],
  roles: readonly string[],
): number {
  return schemaVersionFor(
    props.some(usesComponents) || roles.some((role) => role !== "canvas"),
  );
}

export function documentSchemaVersion(doc: DocumentState): number {
  return schemaVersionFor(
    doc.schemaVersion > schemaVersionFor(false) ||
      doc.pages.some(
        (page) =>
          page.role !== "canvas" ||
          Object.values(page.nodes).some((node) => usesComponents(node.props)),
      ),
  );
}
