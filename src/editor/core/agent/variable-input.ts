import { normalizeColor, readVariableNumber } from "../variables/parse";
import type {
  VariableCollection,
  VariableIndex,
  VariableMode,
  VariableType,
  VariableValue,
} from "../variables/types";
import { parsePropPatch } from "./node-spec";
import { findMode, formatVariableValue } from "./variable-refs";

const SINGLE_VALUE_KEYS = ["fontFamily", "fontSize", "fontWeight"] as const;

export type ModeValuesResult =
  | {
      readonly kind: "ok";
      readonly values: Readonly<Record<string, VariableValue>>;
    }
  | { readonly kind: "unknown-mode"; readonly mode: string }
  | { readonly kind: "invalid-value"; readonly mode: string | null };

export interface VariableListQuery {
  readonly query: string | null;
  readonly type: VariableType | null;
}

export interface VariableListing {
  readonly collections: readonly {
    readonly id: string;
    readonly name: string;
    readonly defaultMode: string;
  }[];
  readonly modes: readonly {
    readonly id: string;
    readonly collection: string;
    readonly name: string;
  }[];
  readonly variables: readonly Readonly<Record<string, string | number>>[];
}

function readTextStyle(raw: unknown): VariableValue | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const hasAll = SINGLE_VALUE_KEYS.every((key) => Object.hasOwn(raw, key));
  if (!hasAll) return null;
  const patch = parsePropPatch(
    {
      fontFamily: Reflect.get(raw, "fontFamily"),
      fontSize: Reflect.get(raw, "fontSize"),
      fontWeight: Reflect.get(raw, "fontWeight"),
    },
    "value",
  );
  if (patch.kind === "invalid") return null;
  const { fontFamily, fontSize, fontWeight } = patch.patch;
  if (
    fontFamily === undefined ||
    fontSize === undefined ||
    fontWeight === undefined
  ) {
    return null;
  }
  return { kind: "textStyle", value: { fontFamily, fontSize, fontWeight } };
}

export function toVariableValue(
  type: VariableType,
  raw: unknown,
): VariableValue | null {
  switch (type) {
    case "color": {
      const value = normalizeColor(raw);
      return value === null ? null : { kind: "color", value };
    }
    case "number": {
      const value = readVariableNumber(raw);
      return value === null ? null : { kind: "number", value };
    }
    case "textStyle":
      return readTextStyle(raw);
  }
}

function isSingleValue(type: VariableType, raw: unknown): boolean {
  if (type !== "textStyle") {
    return typeof raw === "string" || typeof raw === "number";
  }
  return (
    typeof raw === "object" &&
    raw !== null &&
    SINGLE_VALUE_KEYS.some((key) => Object.hasOwn(raw, key))
  );
}

function toModeValue(
  modes: readonly VariableMode[],
  type: VariableType,
  [modeRef, raw]: readonly [string, unknown],
): ModeValuesResult {
  const mode = findMode(modes, modeRef);
  if (mode === null) return { kind: "unknown-mode", mode: modeRef };
  const value = toVariableValue(type, raw);
  return value === null
    ? { kind: "invalid-value", mode: modeRef }
    : { kind: "ok", values: { [mode.id]: value } };
}

export function buildModeValues(
  modes: readonly VariableMode[],
  type: VariableType,
  raw: unknown,
): ModeValuesResult {
  if (isSingleValue(type, raw)) {
    const value = toVariableValue(type, raw);
    return value === null
      ? { kind: "invalid-value", mode: null }
      : {
          kind: "ok",
          values: Object.fromEntries(modes.map((mode) => [mode.id, value])),
        };
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { kind: "invalid-value", mode: null };
  }
  return Object.entries(raw).reduce<ModeValuesResult>(
    (built, entry) => {
      if (built.kind !== "ok") return built;
      const next = toModeValue(modes, type, entry);
      return next.kind === "ok"
        ? { kind: "ok", values: { ...built.values, ...next.values } }
        : next;
    },
    { kind: "ok", values: {} },
  );
}

function matchesQuery(name: string, query: VariableListQuery): boolean {
  return (
    query.query === null ||
    name.toLowerCase().includes(query.query.toLowerCase())
  );
}

function toVariableRows(
  collection: VariableCollection,
  query: VariableListQuery,
): readonly Readonly<Record<string, string | number>>[] {
  return collection.variables
    .filter(
      (variable) =>
        variable.deletedAt === null &&
        (query.type === null || variable.type === query.type) &&
        matchesQuery(variable.name, query),
    )
    .map((variable) => ({
      ...Object.fromEntries(
        collection.modes.flatMap((mode) => {
          const value = Object.hasOwn(variable.values, mode.id)
            ? variable.values[mode.id]
            : undefined;
          return value === undefined
            ? []
            : [[mode.name, formatVariableValue(value)]];
        }),
      ),
      id: variable.id,
      name: variable.name,
      type: variable.type,
    }));
}

function modeName(collection: VariableCollection, modeId: string): string {
  const mode = collection.modes.find((candidate) => candidate.id === modeId);
  return mode === undefined ? modeId : mode.name;
}

export function toVariableListing(
  index: VariableIndex,
  query: VariableListQuery,
): VariableListing {
  return {
    collections: index.collections.map((collection) => ({
      id: collection.id,
      name: collection.name,
      defaultMode: modeName(collection, collection.defaultModeId),
    })),
    modes: index.collections.flatMap((collection) =>
      collection.modes.map((mode) => ({
        id: mode.id,
        collection: collection.id,
        name: mode.name,
      })),
    ),
    variables: index.collections.flatMap((collection) =>
      toVariableRows(collection, query),
    ),
  };
}
