import type {
  InstanceOverride,
  OverrideKey,
  VariantValue,
} from "../components/types";
import type { DocumentState } from "../document";
import type { NodeProps, NodeTree } from "../types";
import type { BindableProp } from "../variables/types";

export interface CreateNodeCommand {
  readonly kind: "createNode";
  readonly pageId: string;
  readonly parentId: string | null;
  readonly index: number | null;
  readonly node: NodeTree;
}

export interface DeleteNodesCommand {
  readonly kind: "deleteNodes";
  readonly pageId: string;
  readonly nodeIds: readonly string[];
}

export interface SetPropsCommand {
  readonly kind: "setProps";
  readonly pageId: string;
  readonly nodeIds: readonly string[];
  readonly props: Partial<Omit<NodeProps, "bindings">>;
}

export interface BindVariableCommand {
  readonly kind: "bindVariable";
  readonly pageId: string;
  readonly nodeIds: readonly string[];
  readonly prop: BindableProp;
  readonly variableId: string | null;
}

export interface SetPageVariableModeCommand {
  readonly kind: "setPageVariableMode";
  readonly pageId: string;
  readonly modeId: string | null;
}

export interface SyncVariablesCommand {
  readonly kind: "syncVariables";
  readonly pageId: string;
  readonly nodeIds: readonly string[] | null;
}

export interface MoveByCommand {
  readonly kind: "moveBy";
  readonly pageId: string;
  readonly nodeIds: readonly string[];
  readonly dx: number;
  readonly dy: number;
}

export interface ReparentCommand {
  readonly kind: "reparent";
  readonly pageId: string;
  readonly nodeIds: readonly string[];
  readonly parentId: string | null;
  readonly index: number | null;
}

export interface ReorderCommand {
  readonly kind: "reorder";
  readonly pageId: string;
  readonly nodeId: string;
  readonly index: number;
}

export interface GroupInLayoutCommand {
  readonly kind: "groupInLayout";
  readonly pageId: string;
  readonly nodeIds: readonly string[];
  readonly groupId: string;
}

export interface DuplicateCommand {
  readonly kind: "duplicate";
  readonly pageId: string;
  readonly nodeIds: readonly string[];
  readonly idMap: Readonly<Record<string, string>>;
  readonly dx: number;
  readonly dy: number;
}

export interface AddPageCommand {
  readonly kind: "addPage";
  readonly pageId: string;
  readonly name: string;
  readonly color: string;
}

export interface DeletePageCommand {
  readonly kind: "deletePage";
  readonly pageId: string;
}

export interface SetPageCommand {
  readonly kind: "setPage";
  readonly pageId: string;
}

export interface RenamePageCommand {
  readonly kind: "renamePage";
  readonly pageId: string;
  readonly name: string;
}

export interface SetPageColorCommand {
  readonly kind: "setPageColor";
  readonly pageId: string;
  readonly color: string;
}

export interface ReorderPageCommand {
  readonly kind: "reorderPage";
  readonly pageId: string;
  readonly index: number;
}

export interface MakeComponentCommand {
  readonly kind: "makeComponent";
  readonly pageId: string;
  readonly nodeId: string;
}

export interface EnsureComponentsPageCommand {
  readonly kind: "ensureComponentsPage";
  readonly pageId: string;
  readonly name: string;
  readonly color: string;
}

export interface AddVariantCommand {
  readonly kind: "addVariant";
  readonly pageId: string;
  readonly componentId: string;
  readonly setId: string;
  readonly idMap: Readonly<Record<string, string>>;
  readonly propertyName: string;
  readonly firstValue: string;
  readonly newValue: string;
}

export interface InsertInstanceCommand {
  readonly kind: "insertInstance";
  readonly pageId: string;
  readonly parentId: string | null;
  readonly index: number | null;
  readonly nodeId: string;
  readonly componentId: string;
  readonly x: number;
  readonly y: number;
}

export interface SetOverridesCommand {
  readonly kind: "setOverrides";
  readonly pageId: string;
  readonly instanceId: string;
  readonly set: readonly InstanceOverride[];
  readonly clear: readonly OverrideKey[];
}

export interface ResetOverridesCommand {
  readonly kind: "resetOverrides";
  readonly pageId: string;
  readonly instanceId: string;
  readonly keys: readonly OverrideKey[] | null;
}

export interface SwapInstanceCommand {
  readonly kind: "swapInstance";
  readonly pageId: string;
  readonly instanceId: string;
  readonly componentId: string;
}

export interface SetInstanceVariantCommand {
  readonly kind: "setInstanceVariant";
  readonly pageId: string;
  readonly instanceId: string;
  readonly value: VariantValue;
}

export interface DetachInstanceCommand {
  readonly kind: "detachInstance";
  readonly pageId: string;
  readonly instanceId: string;
  readonly idMap: Readonly<Record<string, string>>;
}

export interface RestoreComponentCommand {
  readonly kind: "restoreComponent";
  readonly pageId: string;
  readonly componentId: string;
}

export interface SyncInstancesCommand {
  readonly kind: "syncInstances";
  readonly pageId: string;
}

export type Command =
  | CreateNodeCommand
  | DeleteNodesCommand
  | SetPropsCommand
  | MoveByCommand
  | ReparentCommand
  | ReorderCommand
  | GroupInLayoutCommand
  | DuplicateCommand
  | AddPageCommand
  | DeletePageCommand
  | SetPageCommand
  | RenamePageCommand
  | SetPageColorCommand
  | ReorderPageCommand
  | BindVariableCommand
  | SetPageVariableModeCommand
  | SyncVariablesCommand
  | MakeComponentCommand
  | EnsureComponentsPageCommand
  | AddVariantCommand
  | InsertInstanceCommand
  | SetOverridesCommand
  | ResetOverridesCommand
  | SwapInstanceCommand
  | SetInstanceVariantCommand
  | DetachInstanceCommand
  | RestoreComponentCommand
  | SyncInstancesCommand;

export type RejectReason =
  | "unknown-page"
  | "unknown-node"
  | "unknown-parent"
  | "parent-not-frame"
  | "parent-is-mirror"
  | "duplicate-id"
  | "cycle"
  | "empty-selection"
  | "different-parents"
  | "missing-id-map"
  | "last-page"
  | "cross-page-transaction"
  | "unknown-variable"
  | "incompatible-variable"
  | "page-not-loaded"
  | "not-overridable"
  | "instance-child-locked"
  | "page-has-components"
  | "too-deep"
  | "unknown-component"
  | "not-a-frame"
  | "not-an-instance";

export type CommandResult =
  | {
      readonly kind: "ok";
      readonly doc: DocumentState;
      readonly changed: readonly string[];
    }
  | { readonly kind: "rejected"; readonly reason: RejectReason };

export function rejected(reason: RejectReason): CommandResult {
  return { kind: "rejected", reason };
}
