export {
  BINDABLE_PROP_TYPES,
  bindingOf,
  canBindProp,
  TEXT_STYLE_PROPS,
} from "./core/variables/bindable";
export {
  applyVariableOps,
  createDefaultCollection,
  DEFAULT_COLLECTION_NAME,
  DEFAULT_MODE_NAMES,
  type VariableOpRejectReason,
  type VariableOpsResult,
} from "./core/variables/ops";
export {
  MAX_VARIABLE_NAME_DEPTH,
  MAX_VARIABLE_NAME_LENGTH,
  MAX_VARIABLE_NUMBER,
  MAX_VARIABLES_PER_COLLECTION,
  normalizeColor,
  normalizeVariableName,
  parseVariableChanges,
  parseVariableCollection,
  parseVariableOps,
  VARIABLE_NAME_SEPARATOR,
  type CollectionParseResult,
  type DroppedVariable,
} from "./core/variables/parse";
export {
  buildVariableIndex,
  findIndexedVariable,
  resolveBinding,
  type BindingResolution,
} from "./core/variables/resolve";
export { syncDocumentVariables } from "./core/variables/sync-document";
export {
  countVariableUsage,
  findBrokenBindings,
  type BrokenBinding,
} from "./core/variables/usage";
export {
  BINDABLE_PROPS,
  VARIABLE_TYPES,
  type BindableProp,
  type IndexedVariable,
  type TextStyleValue,
  type Variable,
  type VariableBinding,
  type VariableChanges,
  type VariableCollection,
  type VariableIndex,
  type VariableMode,
  type VariableOp,
  type VariableType,
  type VariableValue,
} from "./core/variables/types";
