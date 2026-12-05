export { createDocumentState, type DocumentState } from "./core/document";
export { DEFAULT_PAGE_COLOR } from "./core/factory";
export {
  BASE_SCHEMA_VERSION,
  CURRENT_SCHEMA_VERSION,
  schemaVersionFor,
} from "./core/migrations";
export {
  applyOpsToRows,
  chunk,
  parseProjectChanges,
  type ProjectChanges,
  type ProjectOp,
} from "./core/ops";
export {
  documentToRows,
  parseNodeRow,
  parsePageRow,
  rowsToPages,
  type NodeRow,
  type PageRow,
  type ProjectRows,
  toStoredNodeRow,
  toStoredPageRow,
} from "./core/records";
export { isRecord } from "./core/schema";
export {
  parseAgentEditUndo,
  type AgentEditUndo,
} from "./core/agent/edit-record";
export { documentSchemaVersion } from "./core/components/version";
export {
  mergeRows,
  missingComponentIds,
} from "./core/components/referenced-rows";
export { detachVariableBindings } from "./core/variables/detach";
export { findImageUsages } from "./core/asset-usage";
export {
  loadProject,
  loadProjectJson,
  serializeProject,
  type LoadResult,
  type SerializedProject,
} from "./core/serializer";
export {
  rowsToDocumentState,
  rowsToWireProject,
  type WirePagePayload,
  type WireProject,
} from "./core/wire";
