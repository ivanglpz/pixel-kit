import { toast } from "sonner";
import { v4 as createId } from "uuid";
import { DEFAULT_NODE_PROPS } from "../core/factory";
import type { FontWeight } from "../core/types";
import {
  normalizeColor,
  normalizeVariableName,
  VARIABLE_NAME_SEPARATOR,
  type BindableProp,
  type TextStyleValue,
  type Variable,
  type VariableCollection,
  type VariableMode,
  type VariableOp,
  type VariableType,
  type VariableValue,
} from "../variables";
import { fontWeightOptionsFor } from "../constants/fonts";
import { formatColorLabel, TRANSPARENT } from "./color";

export const VARIABLE_TYPE_ORDER: readonly VariableType[] = [
  "color",
  "number",
  "textStyle",
];

export const VARIABLE_TYPE_LABELS: Readonly<Record<VariableType, string>> = {
  color: "Colors",
  number: "Numbers",
  textStyle: "Text styles",
};

export const VARIABLE_TYPE_NOUNS: Readonly<Record<VariableType, string>> = {
  color: "color",
  number: "number",
  textStyle: "text style",
};

export const NEW_VARIABLE_NAMES: Readonly<Record<VariableType, string>> = {
  color: "New color",
  number: "New number",
  textStyle: "New text style",
};

export const NATURAL_BINDABLE_PROP: Readonly<
  Record<VariableType, BindableProp | null>
> = {
  color: "fillColor",
  number: null,
  textStyle: "textStyle",
};

const TRANSPARENT_HEX = "#00000000";
const DEFAULT_COLOR = "#a3a3a3";
const DEFAULT_NUMBER = 8;
const DEFAULT_TEXT_STYLE_SIZE = 16;
const DEFAULT_TEXT_STYLE_WEIGHT: FontWeight = "400";
const DUPLICATE_SUFFIX = " copy";

export interface VariableFolderGroup {
  readonly folder: string;
  readonly variables: readonly Variable[];
}

export interface VariableTypeGroup {
  readonly type: VariableType;
  readonly folders: readonly VariableFolderGroup[];
  readonly loose: readonly Variable[];
  readonly count: number;
}

export interface BindTarget {
  readonly prop: BindableProp;
  readonly label: string;
}

export type VariableNameCheck =
  | { readonly kind: "ok"; readonly name: string }
  | { readonly kind: "invalid" }
  | { readonly kind: "duplicate"; readonly name: string };

export function pickCollection(
  collections: readonly VariableCollection[] | undefined,
): VariableCollection | null {
  return collections === undefined ? null : (collections[0] ?? null);
}

export function resolveModeId(
  collection: VariableCollection,
  pageModeId: string | null,
): string {
  return pageModeId !== null &&
    collection.modes.some((mode) => mode.id === pageModeId)
    ? pageModeId
    : collection.defaultModeId;
}

export function liveVariables(
  collection: VariableCollection | null,
): readonly Variable[] {
  return collection === null
    ? []
    : collection.variables.filter((variable) => variable.deletedAt === null);
}

export function findVariable(
  collection: VariableCollection | null,
  variableId: string,
): Variable | null {
  return (
    collection?.variables.find((variable) => variable.id === variableId) ?? null
  );
}

export function readVariableValue(
  variable: Variable,
  modeId: string,
  defaultModeId: string,
): VariableValue | null {
  if (Object.hasOwn(variable.values, modeId)) return variable.values[modeId];
  return Object.hasOwn(variable.values, defaultModeId)
    ? variable.values[defaultModeId]
    : null;
}

export function formatTextStyle(style: TextStyleValue): string {
  return `${style.fontFamily} ${style.fontSize}/${style.fontWeight}`;
}

export function formatVariableValue(value: VariableValue | null): string {
  if (value === null) return "";
  switch (value.kind) {
    case "color":
      return formatColorLabel(value.value);
    case "number":
      return String(value.value);
    case "textStyle":
      return formatTextStyle(value.value);
  }
}

export function splitVariableName(name: string): {
  readonly folder: string | null;
  readonly leaf: string;
} {
  const cut = name.lastIndexOf(VARIABLE_NAME_SEPARATOR);
  return cut === -1
    ? { folder: null, leaf: name }
    : { folder: name.slice(0, cut), leaf: name.slice(cut + 1) };
}

export function matchesVariableQuery(
  variable: Variable,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  return needle === "" || variable.name.toLowerCase().includes(needle);
}

function byName(left: Variable, right: Variable): number {
  return left.name.localeCompare(right.name);
}

function groupByFolder(
  variables: readonly Variable[],
): readonly VariableFolderGroup[] {
  const folders = [
    ...new Set(
      variables.flatMap((variable) => {
        const { folder } = splitVariableName(variable.name);
        return folder === null ? [] : [folder];
      }),
    ),
  ].toSorted((left, right) => left.localeCompare(right));
  return folders.map((folder) => ({
    folder,
    variables: variables
      .filter((variable) => splitVariableName(variable.name).folder === folder)
      .toSorted(byName),
  }));
}

export function groupVariables(
  variables: readonly Variable[],
  query: string,
): readonly VariableTypeGroup[] {
  const visible = variables.filter((variable) =>
    matchesVariableQuery(variable, query),
  );
  return VARIABLE_TYPE_ORDER.map((type) => {
    const ofType = visible.filter((variable) => variable.type === type);
    return {
      type,
      folders: groupByFolder(ofType),
      loose: ofType
        .filter((variable) => splitVariableName(variable.name).folder === null)
        .toSorted(byName),
      count: ofType.length,
    };
  });
}

export function variablesOfType(
  variables: readonly Variable[],
  type: VariableType,
): readonly Variable[] {
  return variables.filter((variable) => variable.type === type);
}

export function toVariableColor(value: string): string | null {
  return normalizeColor(value === TRANSPARENT ? TRANSPARENT_HEX : value);
}

export function defaultVariableValue(type: VariableType): VariableValue {
  switch (type) {
    case "color":
      return { kind: "color", value: DEFAULT_COLOR };
    case "number":
      return { kind: "number", value: DEFAULT_NUMBER };
    case "textStyle":
      return {
        kind: "textStyle",
        value: {
          fontFamily: DEFAULT_NODE_PROPS.fontFamily,
          fontSize: DEFAULT_TEXT_STYLE_SIZE,
          fontWeight: DEFAULT_TEXT_STYLE_WEIGHT,
        },
      };
  }
}

function isNameUsed(
  collection: VariableCollection | null,
  name: string,
  exceptId: string | null,
): boolean {
  return liveVariables(collection).some(
    (variable) => variable.id !== exceptId && variable.name === name,
  );
}

export function uniqueVariableName(
  collection: VariableCollection | null,
  base: string,
): string {
  const taken = (candidate: string) => isNameUsed(collection, candidate, null);
  if (!taken(base)) return base;
  const suffix = Array.from({ length: liveVariables(collection).length + 1 })
    .map((_, index) => index + 2)
    .find((count) => !taken(`${base} ${count}`));
  return `${base} ${suffix ?? Date.now()}`;
}

export function checkVariableName(
  collection: VariableCollection | null,
  raw: string,
  exceptId: string | null,
): VariableNameCheck {
  const name = normalizeVariableName(raw);
  if (name === null) return { kind: "invalid" };
  return isNameUsed(collection, name, exceptId)
    ? { kind: "duplicate", name }
    : { kind: "ok", name };
}

export function describeNameCheck(check: VariableNameCheck): string | null {
  switch (check.kind) {
    case "ok":
      return null;
    case "invalid":
      return `Names can't be empty or end with "${VARIABLE_NAME_SEPARATOR}".`;
    case "duplicate":
      return `A variable named "${check.name}" already exists.`;
  }
}

function valuesForEveryMode(
  modes: readonly VariableMode[],
  value: VariableValue,
): Readonly<Record<string, VariableValue>> {
  return Object.fromEntries(modes.map((mode) => [mode.id, value]));
}

export interface CreateVariablePlan {
  readonly id: string;
  readonly build: (collection: VariableCollection) => readonly VariableOp[];
}

export function planCreateVariable(
  type: VariableType,
  folder: string | null,
): CreateVariablePlan {
  const id = createId();
  const base =
    folder === null
      ? NEW_VARIABLE_NAMES[type]
      : `${folder}${VARIABLE_NAME_SEPARATOR}${NEW_VARIABLE_NAMES[type]}`;
  return {
    id,
    build: (collection) => [
      {
        kind: "createVariable",
        variable: {
          id,
          name: uniqueVariableName(collection, base),
          type,
          values: valuesForEveryMode(
            collection.modes,
            defaultVariableValue(type),
          ),
          deletedAt: null,
        },
      },
    ],
  };
}

export function buildDuplicateVariableOps(
  variable: Variable,
): (collection: VariableCollection) => readonly VariableOp[] {
  const id = createId();
  return (collection) => [
    {
      kind: "createVariable",
      variable: {
        ...variable,
        id,
        name: uniqueVariableName(
          collection,
          `${variable.name}${DUPLICATE_SUFFIX}`,
        ),
        deletedAt: null,
      },
    },
  ];
}

export function buildRenameVariableOps(
  variableId: string,
  name: string,
): () => readonly VariableOp[] {
  return () => [{ kind: "updateVariable", variableId, name, values: null }];
}

export function buildVariableValueOps(
  variableId: string,
  modeId: string,
  value: VariableValue,
): () => readonly VariableOp[] {
  return () => [
    {
      kind: "updateVariable",
      variableId,
      name: null,
      values: { [modeId]: value },
    },
  ];
}

export function buildDeleteVariableOps(
  variableId: string,
): () => readonly VariableOp[] {
  return () => [{ kind: "deleteVariable", variableId }];
}

export function buildRenameModeOps(
  modeId: string,
  name: string,
): () => readonly VariableOp[] {
  return () => [{ kind: "renameMode", modeId, name }];
}

export function withTextStyleFamily(
  style: TextStyleValue,
  fontFamily: string,
): TextStyleValue {
  const weights = fontWeightOptionsFor(fontFamily).map(
    (option) => option.value,
  );
  const fontWeight =
    weights.length === 0 || weights.includes(style.fontWeight)
      ? style.fontWeight
      : weights[0];
  return { ...style, fontFamily, fontWeight };
}

export interface BindableField {
  readonly propKey: BindableProp;
  readonly ariaLabel: string;
}

export function fieldBindTargets(
  fields: readonly BindableField[],
): readonly BindTarget[] {
  return fields.map((field) => ({
    prop: field.propKey,
    label: field.ariaLabel,
  }));
}

export function bindTargetsLabel(targets: readonly BindTarget[]): string {
  return targets.length === 1
    ? `Apply variable to ${targets[0].label.toLowerCase()}`
    : "Apply variable";
}

export interface VariableNavTarget {
  readonly type: VariableType | "all";
  readonly folder: string | null;
}

export function filterVariablesForNav(
  variables: readonly Variable[],
  nav: VariableNavTarget,
  query: string,
): readonly Variable[] {
  return VARIABLE_TYPE_ORDER.flatMap((type) =>
    nav.type !== "all" && nav.type !== type
      ? []
      : variables
          .filter(
            (variable) =>
              variable.type === type &&
              matchesVariableQuery(variable, query) &&
              (nav.folder === null ||
                splitVariableName(variable.name).folder === nav.folder),
          )
          .toSorted(byName),
  );
}

export function copyVariableName(name: string) {
  void navigator.clipboard
    .writeText(name)
    .then(() => toast.success("Name copied"))
    .catch(() => toast.error("Couldn't copy the name."));
}
