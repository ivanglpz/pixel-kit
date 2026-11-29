import type { FontWeight } from "../types";

export const VARIABLE_TYPES = ["color", "number", "textStyle"] as const;
export type VariableType = (typeof VARIABLE_TYPES)[number];

export interface TextStyleValue {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly fontWeight: FontWeight;
}

export type VariableValue =
  | { readonly kind: "color"; readonly value: string }
  | { readonly kind: "number"; readonly value: number }
  | { readonly kind: "textStyle"; readonly value: TextStyleValue };

export interface VariableMode {
  readonly id: string;
  readonly name: string;
}

export interface Variable {
  readonly id: string;
  readonly name: string;
  readonly type: VariableType;
  readonly values: Readonly<Record<string, VariableValue>>;
  readonly deletedAt: string | null;
}

export interface VariableCollection {
  readonly id: string;
  readonly organizationId: string;
  readonly name: string;
  readonly modes: readonly VariableMode[];
  readonly defaultModeId: string;
  readonly variables: readonly Variable[];
  readonly rev: number;
}

export interface IndexedVariable {
  readonly variable: Variable;
  readonly collectionId: string;
  readonly modes: readonly VariableMode[];
  readonly defaultModeId: string;
}

export interface VariableIndex {
  readonly collections: readonly VariableCollection[];
  readonly variables: Readonly<Record<string, IndexedVariable>>;
}

export const BINDABLE_PROPS = [
  "fillColor",
  "strokeColor",
  "borderRadius",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
  "gap",
  "padding",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "textStyle",
] as const;
export type BindableProp = (typeof BINDABLE_PROPS)[number];

export interface VariableBinding {
  readonly prop: BindableProp;
  readonly variableId: string;
}

export type VariableOp =
  | { readonly kind: "createVariable"; readonly variable: Variable }
  | {
      readonly kind: "updateVariable";
      readonly variableId: string;
      readonly name: string | null;
      readonly values: Readonly<Record<string, VariableValue>> | null;
    }
  | { readonly kind: "deleteVariable"; readonly variableId: string }
  | {
      readonly kind: "renameMode";
      readonly modeId: string;
      readonly name: string;
    };

export interface VariableChanges {
  readonly organizationId: string;
  readonly collectionId: string | null;
  readonly baseRev: number;
  readonly ops: readonly VariableOp[];
}
