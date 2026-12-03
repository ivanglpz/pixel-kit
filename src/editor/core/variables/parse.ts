import { FONT_WEIGHTS, type FontWeight } from "../types";
import {
  BINDABLE_PROPS,
  VARIABLE_TYPES,
  type BindableProp,
  type TextStyleValue,
  type Variable,
  type VariableBinding,
  type VariableChanges,
  type VariableCollection,
  type VariableMode,
  type VariableOp,
  type VariableType,
  type VariableValue,
} from "./types";

export const MAX_VARIABLES_PER_COLLECTION = 1000;
export const MAX_VARIABLE_NAME_LENGTH = 100;
export const MAX_VARIABLE_NAME_DEPTH = 4;
export const MAX_VARIABLE_OPS = 1000;
export const VARIABLE_NAME_SEPARATOR = "/";

const SHORT_HEX_PATTERN = /^#([0-9a-f]{3,4})$/i;
const LONG_HEX_PATTERN = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i;

type JsonRecord = Readonly<Record<string, unknown>>;

export type InvalidCollectionReason =
  | "not-an-object"
  | "missing-id"
  | "missing-organization"
  | "missing-modes"
  | "unknown-default-mode"
  | "invalid-rev";

export type DroppedVariableReason =
  | "not-an-object"
  | "missing-id"
  | "invalid-name"
  | "unknown-type"
  | "invalid-value"
  | "missing-mode-value"
  | "duplicate-id";

export interface DroppedVariable {
  readonly index: number;
  readonly variableId: string | null;
  readonly reason: DroppedVariableReason;
}

export type CollectionParseResult =
  | {
      readonly kind: "ok";
      readonly collection: VariableCollection;
      readonly dropped: readonly DroppedVariable[];
    }
  | { readonly kind: "invalid"; readonly reason: InvalidCollectionReason };

type ParsedVariable =
  | { readonly kind: "ok"; readonly variable: Variable }
  | { readonly kind: "dropped"; readonly reason: DroppedVariableReason };

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readId(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function expandShortHex(digits: string): string {
  return digits
    .split("")
    .map((digit) => `${digit}${digit}`)
    .join("");
}

export function normalizeColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const shortDigits = SHORT_HEX_PATTERN.exec(trimmed)?.[1];
  if (shortDigits !== undefined) {
    return `#${expandShortHex(shortDigits)}`.toLowerCase();
  }
  return LONG_HEX_PATTERN.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function normalizeVariableName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const segments = value
    .split(VARIABLE_NAME_SEPARATOR)
    .map((segment) => segment.trim());
  if (segments.some((segment) => segment === "")) return null;
  if (segments.length > MAX_VARIABLE_NAME_DEPTH) return null;
  const name = segments.join(VARIABLE_NAME_SEPARATOR);
  return name.length > MAX_VARIABLE_NAME_LENGTH ? null : name;
}

function readVariableType(value: unknown): VariableType | null {
  return VARIABLE_TYPES.find((type) => type === value) ?? null;
}

function readFontWeight(value: unknown): FontWeight | null {
  return FONT_WEIGHTS.find((weight) => weight === value) ?? null;
}

function readFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readTextStyle(value: unknown): TextStyleValue | null {
  if (!isRecord(value)) return null;
  const fontFamily = readId(value.fontFamily);
  const fontSize = readFiniteNumber(value.fontSize);
  const fontWeight = readFontWeight(value.fontWeight);
  if (fontFamily === null || fontSize === null || fontWeight === null) {
    return null;
  }
  return fontSize > 0 ? { fontFamily, fontSize, fontWeight } : null;
}

export const MAX_VARIABLE_NUMBER = 10_000;

export function readVariableNumber(value: unknown): number | null {
  const number = readFiniteNumber(value);
  return number !== null && number >= 0 && number <= MAX_VARIABLE_NUMBER
    ? number
    : null;
}

export function parseVariableValue(raw: unknown): VariableValue | null {
  if (!isRecord(raw)) return null;
  switch (raw.kind) {
    case "color": {
      const value = normalizeColor(raw.value);
      return value === null ? null : { kind: "color", value };
    }
    case "number": {
      const value = readVariableNumber(raw.value);
      return value === null ? null : { kind: "number", value };
    }
    case "textStyle": {
      const value = readTextStyle(raw.value);
      return value === null ? null : { kind: "textStyle", value };
    }
    default:
      return null;
  }
}

export function parseVariableValues(
  raw: unknown,
): Readonly<Record<string, VariableValue>> | null {
  if (!isRecord(raw)) return null;
  const entries = Object.entries(raw).map(
    ([modeId, value]) => [modeId, parseVariableValue(value)] as const,
  );
  const valid = entries.flatMap(([modeId, value]) =>
    value === null ? [] : [[modeId, value] as const],
  );
  return valid.length === entries.length ? Object.fromEntries(valid) : null;
}

function readModes(raw: unknown): readonly VariableMode[] | null {
  if (!Array.isArray(raw)) return null;
  const modes = raw.flatMap((item): VariableMode[] => {
    if (!isRecord(item)) return [];
    const id = readId(item.id);
    const name = readModeName(item.name);
    return id === null || name === null ? [] : [{ id, name }];
  });
  const unique = modes.filter(
    (mode, index) =>
      modes.findIndex((candidate) => candidate.id === mode.id) === index,
  );
  return unique.length === 0 ? null : unique;
}

function readDeletedAt(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function parseVariable(
  raw: unknown,
  modes: readonly VariableMode[],
): ParsedVariable {
  if (!isRecord(raw)) return { kind: "dropped", reason: "not-an-object" };
  const id = readId(raw.id);
  if (id === null) return { kind: "dropped", reason: "missing-id" };
  const name = normalizeVariableName(raw.name);
  if (name === null) return { kind: "dropped", reason: "invalid-name" };
  const type = readVariableType(raw.type);
  if (type === null) return { kind: "dropped", reason: "unknown-type" };
  const values = parseVariableValues(raw.values);
  if (values === null) return { kind: "dropped", reason: "invalid-value" };
  if (Object.values(values).some((value) => value.kind !== type)) {
    return { kind: "dropped", reason: "invalid-value" };
  }
  if (!modes.every((mode) => Object.hasOwn(values, mode.id))) {
    return { kind: "dropped", reason: "missing-mode-value" };
  }
  const modeValues = Object.fromEntries(
    modes.flatMap((mode) => {
      const value = values[mode.id];
      return value === undefined ? [] : [[mode.id, value]];
    }),
  );
  return {
    kind: "ok",
    variable: {
      id,
      name,
      type,
      values: modeValues,
      deletedAt: readDeletedAt(raw.deletedAt),
    },
  };
}

interface VariableAccumulator {
  readonly variables: readonly Variable[];
  readonly dropped: readonly DroppedVariable[];
}

function collectVariable(
  accumulator: VariableAccumulator,
  parsed: ParsedVariable,
  index: number,
  raw: unknown,
): VariableAccumulator {
  const variableId = isRecord(raw) ? readId(raw.id) : null;
  if (parsed.kind === "dropped") {
    return {
      ...accumulator,
      dropped: [
        ...accumulator.dropped,
        { index, variableId, reason: parsed.reason },
      ],
    };
  }
  const isDuplicate = accumulator.variables.some(
    (variable) => variable.id === parsed.variable.id,
  );
  return isDuplicate
    ? {
        ...accumulator,
        dropped: [
          ...accumulator.dropped,
          { index, variableId, reason: "duplicate-id" },
        ],
      }
    : {
        ...accumulator,
        variables: [...accumulator.variables, parsed.variable],
      };
}

type CollectionHead =
  | {
      readonly kind: "ok";
      readonly id: string;
      readonly organizationId: string;
      readonly modes: readonly VariableMode[];
      readonly defaultModeId: string;
      readonly rev: number;
    }
  | { readonly kind: "invalid"; readonly reason: InvalidCollectionReason };

function readRev(value: unknown): number | null {
  const rev = readFiniteNumber(value);
  return rev !== null && Number.isInteger(rev) && rev >= 0 ? rev : null;
}

function readCollectionHead(raw: JsonRecord): CollectionHead {
  const id = readId(raw.id);
  if (id === null) return { kind: "invalid", reason: "missing-id" };
  const organizationId = readId(raw.organizationId);
  if (organizationId === null) {
    return { kind: "invalid", reason: "missing-organization" };
  }
  const modes = readModes(raw.modes);
  if (modes === null) return { kind: "invalid", reason: "missing-modes" };
  const defaultMode =
    modes.find((mode) => mode.id === raw.defaultModeId) ?? null;
  if (defaultMode === null) {
    return { kind: "invalid", reason: "unknown-default-mode" };
  }
  const rev = readRev(raw.rev);
  if (rev === null) return { kind: "invalid", reason: "invalid-rev" };
  return {
    kind: "ok",
    id,
    organizationId,
    modes,
    defaultModeId: defaultMode.id,
    rev,
  };
}

export function parseVariableCollection(raw: unknown): CollectionParseResult {
  if (!isRecord(raw)) return { kind: "invalid", reason: "not-an-object" };
  const head = readCollectionHead(raw);
  if (head.kind === "invalid") return head;

  const rawVariables = Array.isArray(raw.variables) ? raw.variables : [];
  const collected = rawVariables.reduce<VariableAccumulator>(
    (accumulator, item: unknown, index) =>
      collectVariable(
        accumulator,
        parseVariable(item, head.modes),
        index,
        item,
      ),
    { variables: [], dropped: [] },
  );

  return {
    kind: "ok",
    collection: {
      id: head.id,
      organizationId: head.organizationId,
      name: typeof raw.name === "string" ? raw.name : head.id,
      modes: head.modes,
      defaultModeId: head.defaultModeId,
      variables: collected.variables,
      rev: head.rev,
    },
    dropped: collected.dropped,
  };
}

function readBindableProp(value: unknown): BindableProp | null {
  return BINDABLE_PROPS.find((prop) => prop === value) ?? null;
}

function readBinding(raw: unknown): VariableBinding | null {
  if (!isRecord(raw)) return null;
  const prop = readBindableProp(raw.prop);
  const variableId = readId(raw.variableId);
  return prop === null || variableId === null ? null : { prop, variableId };
}

export function readBindings(raw: unknown): readonly VariableBinding[] {
  if (!Array.isArray(raw)) return [];
  const bindings = raw.flatMap((item: unknown) => {
    const binding = readBinding(item);
    return binding === null ? [] : [binding];
  });
  return bindings.filter(
    (binding, index) =>
      bindings.findIndex((candidate) => candidate.prop === binding.prop) ===
      index,
  );
}

function parseCreatedVariable(raw: unknown): Variable | null {
  if (!isRecord(raw)) return null;
  const id = readId(raw.id);
  const name = normalizeVariableName(raw.name);
  const type = readVariableType(raw.type);
  const values = parseVariableValues(raw.values);
  if (id === null || name === null || type === null || values === null) {
    return null;
  }
  return { id, name, type, values, deletedAt: null };
}

function parseUpdateOp(raw: JsonRecord): VariableOp | null {
  const variableId = readId(raw.variableId);
  if (variableId === null) return null;
  const name = raw.name === null ? null : normalizeVariableName(raw.name);
  if (raw.name !== null && name === null) return null;
  const values = raw.values === null ? null : parseVariableValues(raw.values);
  if (raw.values !== null && values === null) return null;
  return { kind: "updateVariable", variableId, name, values };
}

export function readModeName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name === "" || name.length > MAX_VARIABLE_NAME_LENGTH ? null : name;
}

function parseVariableOp(raw: unknown): VariableOp | null {
  if (!isRecord(raw)) return null;
  switch (raw.kind) {
    case "createVariable": {
      const variable = parseCreatedVariable(raw.variable);
      return variable === null ? null : { kind: "createVariable", variable };
    }
    case "updateVariable":
      return parseUpdateOp(raw);
    case "deleteVariable": {
      const variableId = readId(raw.variableId);
      return variableId === null
        ? null
        : { kind: "deleteVariable", variableId };
    }
    case "renameMode": {
      const modeId = readId(raw.modeId);
      const name = readModeName(raw.name);
      return modeId === null || name === null
        ? null
        : { kind: "renameMode", modeId, name };
    }
    default:
      return null;
  }
}

export function parseVariableOps(raw: unknown): readonly VariableOp[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_VARIABLE_OPS) return null;
  const parsed = raw.map(parseVariableOp);
  const valid = parsed.flatMap((op) => (op === null ? [] : [op]));
  return valid.length === parsed.length ? valid : null;
}

export function parseVariableChanges(raw: unknown): VariableChanges | null {
  if (!isRecord(raw)) return null;
  const organizationId = readId(raw.organizationId);
  if (organizationId === null) return null;
  const collectionId =
    raw.collectionId === null ? null : readId(raw.collectionId);
  if (raw.collectionId !== null && collectionId === null) return null;
  const baseRev = readFiniteNumber(raw.baseRev);
  if (baseRev === null || !Number.isInteger(baseRev) || baseRev < 0) {
    return null;
  }
  const ops = parseVariableOps(raw.ops);
  return ops === null ? null : { organizationId, collectionId, baseRev, ops };
}
