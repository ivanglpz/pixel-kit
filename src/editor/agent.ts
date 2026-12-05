export {
  AGENT_PROP_KEYS,
  AGENT_PROP_RULES,
  CATALOG_FONT_FAMILIES,
  pickAgentProps,
  type AgentPropKey,
  type AgentPropRules,
  type AgentProps,
  type AgentPropValue,
  type PropRule,
} from "./core/agent/prop-rules";
export {
  MAX_TREE_TEXT_LENGTH,
  toCompactTree,
  type CompactNodeRow,
  type CompactPropRow,
  type CompactTree,
  type CompactTreeInstances,
} from "./core/agent/compact-tree";
export {
  describeOverridableProps,
  toComponentListing,
  type ComponentListing,
  type ComponentListingLimits,
  type ComponentRow,
  type ComponentSetRow,
  type ComponentSlotRow,
} from "./core/agent/component-listing";
export {
  CODE_FORMATS,
  exportPageCode,
  type CodeExport,
  type CodeFormat,
} from "./core/code-export";
export {
  freshComponentIndex,
  type ComponentIndex,
} from "./core/components/index-components";
export {
  MAX_INSTANCE_DEPTH,
  PAGE_ROLES,
  type PageRole,
} from "./core/components/types";
export { readPageRole } from "./core/components/parse";
export { instanceChildId, isInstanceChildId } from "./core/components/address";
export {
  describeNodes,
  type AgentNodeDetails,
  type AgentNodeLimits,
  type AgentNodeLookup,
} from "./core/agent/node-details";
export {
  AGENT_NODE_KINDS,
  collectDraftSources,
  COLOR_PATTERN,
  DEFAULT_ICON_VARIANT,
  iconSourceKey,
  MAX_COLOR_LENGTH,
  MAX_NODE_SPEC_DEPTH,
  parseNodeSpec,
  parsePropPatch,
  type AgentIconSource,
  type AgentImageSource,
  type AgentNodeKind,
  type AgentPropPatch,
  type DraftSources,
  type NodeDraft,
} from "./core/agent/node-spec";
export {
  MAX_AGENT_CREATED_NODES,
  REF_PREFIX,
  toCommands,
  type AgentOperation,
  type AgentResources,
  type OperationErrorReason,
} from "./core/agent/to-commands";
export {
  DEFAULT_MODE_REF,
  findVariableByRef,
  type AgentBindingDetails,
  type AgentVariableRef,
} from "./core/agent/variable-refs";
export {
  buildModeValues,
  toVariableListing,
  type ModeValuesResult,
  type VariableListing,
} from "./core/agent/variable-input";
export {
  BINDABLE_PROP_TYPES,
  TEXT_STYLE_PROPS,
} from "./core/variables/bindable";
export { countVariableUsage } from "./core/variables/usage";
export {
  MAX_VARIABLE_NAME_LENGTH,
  normalizeVariableName,
} from "./core/variables/parse";
export {
  BINDABLE_PROPS,
  VARIABLE_TYPES,
  type BindableProp,
  type VariableIndex,
  type VariableOp,
  type VariableType,
  type VariableValue,
} from "./core/variables/types";
export type { VariableOpRejectReason } from "./core/variables/ops";
export {
  planAgentEdit,
  planAgentEditFrom,
  type AgentEditPlan,
} from "./core/agent/plan-edit";
export {
  buildAgentEdit,
  parseAgentEditUndo,
  type AgentEditCapture,
  type AgentEditUndo,
} from "./core/agent/edit-record";
export { applyCommands, type BatchResult } from "./core/batch";
export type { Command, RejectReason } from "./core/commands/types";
export {
  createDocumentState,
  getPage,
  type DocumentState,
  type PageState,
} from "./core/document";
export { DEFAULT_NODE_PROPS, DEFAULT_PAGE_COLOR } from "./core/factory";
export { diffDocuments, type ProjectChanges, type ProjectOp } from "./core/ops";
export {
  ALIGN_ITEMS,
  FLEX_DIRECTIONS,
  FLEX_WRAPS,
  FONT_WEIGHTS,
  JUSTIFY_CONTENTS,
  NODE_KINDS,
  TEXT_ALIGNS,
  VERTICAL_ALIGNS,
  type ImageRef,
  type NodeKind,
} from "./core/types";
export { searchFonts } from "./core/fonts/search-fonts";
export {
  FONT_CATEGORIES,
  type FontCatalogEntry,
  type FontCategory,
} from "./core/fonts/types";
export {
  buildAgentIconSource,
  listAgentIconCatalogs,
  loadAgentIconIndex,
  searchAgentIcons,
  type AgentIcon,
  type AgentIconCatalog,
  type AgentIconRequest,
  type AgentIconSearch,
} from "./icon-catalogs/agent-icons";
