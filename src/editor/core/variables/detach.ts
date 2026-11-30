import {
  EMPTY_VARIABLE_INDEX,
  type DocumentState,
  type PageState,
  type StoredNode,
} from "../document";

function detachNode(node: StoredNode): StoredNode {
  if (node.props.bindings.length === 0) return node;
  return { ...node, props: { ...node.props, bindings: [] } };
}

function detachPage(page: PageState): PageState {
  return {
    ...page,
    variableModeId: null,
    nodes: Object.fromEntries(
      Object.entries(page.nodes).map(([id, node]) => [id, detachNode(node)]),
    ),
  };
}

export function detachVariableBindings(doc: DocumentState): DocumentState {
  return {
    ...doc,
    pages: doc.pages.map(detachPage),
    variables: EMPTY_VARIABLE_INDEX,
  };
}
