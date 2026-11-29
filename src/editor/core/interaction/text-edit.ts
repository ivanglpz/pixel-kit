import { getCurrentPage, getNode, type PageState } from "../document";
import { multiplyMatrix, type Matrix } from "../matrix";
import type { EditorCore } from "../session";
import { getWorldMatrix } from "../tree";
import { IDLE_INTERACTION } from "./types";

export function beginTextEdit(core: EditorCore, nodeId: string): boolean {
  const page = getCurrentPage(core.getSnapshot().doc);
  const node = page === null ? null : getNode(page, nodeId);
  if (node === null) return false;
  if (node.kind !== "TEXT" || node.props.sourceShapeId !== null) return false;
  core.select([nodeId]);
  core.setInteraction({ kind: "text-edit", nodeId });
  return true;
}

export function commitTextEdit(
  core: EditorCore,
  nodeId: string,
  text: string,
): void {
  const { doc, interaction } = core.getSnapshot();
  if (interaction.kind !== "text-edit" || interaction.nodeId !== nodeId) return;
  core.setInteraction(IDLE_INTERACTION);
  const page = getCurrentPage(doc);
  const node = page === null ? null : getNode(page, nodeId);
  if (page === null || node === null || node.props.text === text) return;
  core.dispatch({
    kind: "setProps",
    pageId: page.id,
    nodeIds: [nodeId],
    props: { text },
  });
}

export function resolveScreenMatrix(page: PageState, nodeId: string): Matrix {
  const { scale, position } = page.viewport;
  return multiplyMatrix(
    [scale.x, 0, 0, scale.y, position.x, position.y],
    getWorldMatrix(page, nodeId),
  );
}
