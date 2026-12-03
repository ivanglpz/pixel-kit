import { DEFAULT_NODE_PROPS } from "../factory";
import { ICON_STROKE_COLOR, ICON_STROKE_WIDTH } from "../interaction/external";
import { KIND_LABELS } from "../labels";
import { isRecord, type JsonRecord } from "../schema";
import type { NodeKind, NodeProps } from "../types";
import {
  AGENT_PROP_KEYS,
  AGENT_PROP_RULES,
  type AgentPropKey,
  type AgentProps,
  type PropRule,
} from "./prop-rules";
import {
  isBindableProp,
  isVariableRefShape,
  readVariableRefValue,
  withIconVariableRefs,
  type AgentVariableRef,
} from "./variable-refs";

export const AGENT_NODE_KINDS = [
  "FRAME",
  "TEXT",
  "IMAGE",
  "ICON",
] as const satisfies readonly NodeKind[];
export type AgentNodeKind = (typeof AGENT_NODE_KINDS)[number];

export const MAX_NODE_SPEC_DEPTH = 32;
export const DEFAULT_ICON_VARIANT = "default";
export const MAX_COLOR_LENGTH = 64;
export const COLOR_PATTERN = /^[#a-zA-Z0-9(),.%\s-]+$/;
const MAX_SOURCE_ID_LENGTH = 100;
const TEXT_STYLE_KEY = "textStyle";

export type AgentPropPatch = Partial<AgentProps>;

export interface AgentImageSource {
  readonly assetId: string;
}

export interface AgentIconSource {
  readonly catalogId: string;
  readonly name: string;
  readonly variant: string;
}

export interface NodeDraft {
  readonly kind: AgentNodeKind;
  readonly name: string | null;
  readonly patch: AgentPropPatch;
  readonly props: NodeProps;
  readonly image: AgentImageSource | null;
  readonly icon: AgentIconSource | null;
  readonly variables: readonly AgentVariableRef[];
  readonly children: readonly NodeDraft[];
}

export type SpecIssue = {
  readonly kind: "invalid";
  readonly path: string;
  readonly message: string;
};

export type NodeSpecResult =
  | { readonly kind: "ok"; readonly draft: NodeDraft }
  | SpecIssue;

export type PropPatchResult =
  | {
      readonly kind: "ok";
      readonly patch: AgentPropPatch;
      readonly variables: readonly AgentVariableRef[];
    }
  | SpecIssue;

type SplitProps =
  | {
      readonly kind: "ok";
      readonly literal: JsonRecord;
      readonly variables: readonly AgentVariableRef[];
    }
  | SpecIssue;

type SourceResult<Source> =
  | { readonly kind: "ok"; readonly source: Source | null }
  | SpecIssue;

const KIND_DEFAULTS: Readonly<Record<AgentNodeKind, Partial<NodeProps>>> = {
  FRAME: {},
  TEXT: {},
  IMAGE: {},
  ICON: { strokeColor: ICON_STROKE_COLOR, strokeWidth: ICON_STROKE_WIDTH },
};

function invalid(path: string, message: string): SpecIssue {
  return { kind: "invalid", path, message };
}

function isAgentPropKey(key: string): key is AgentPropKey {
  return AGENT_PROP_KEYS.some((candidate) => candidate === key);
}

function isAgentNodeKind(value: unknown): value is AgentNodeKind {
  return AGENT_NODE_KINDS.some((kind) => kind === value);
}

type RuleOf<Kind extends PropRule["kind"]> = Extract<PropRule, { kind: Kind }>;

function describeNumberIssue(
  rule: RuleOf<"number">,
  value: unknown,
): string | null {
  const isValid =
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= rule.min &&
    value <= rule.max;
  return isValid ? null : `must be a number from ${rule.min} to ${rule.max}`;
}

function describeColorIssue(value: unknown): string | null {
  const isValid =
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_COLOR_LENGTH &&
    COLOR_PATTERN.test(value);
  return isValid
    ? null
    : "must be a color such as #1f2937, #1f293780 or transparent";
}

function describeTextIssue(
  rule: RuleOf<"text">,
  value: unknown,
): string | null {
  return typeof value === "string" && value.length <= rule.maxLength
    ? null
    : `must be a string of at most ${rule.maxLength} characters`;
}

function describeEnumIssue(
  rule: RuleOf<"enum">,
  value: unknown,
): string | null {
  return typeof value === "string" && rule.values.includes(value)
    ? null
    : (rule.issue ?? `must be one of ${rule.values.join(", ")}`);
}

function describeRuleIssue(rule: PropRule, value: unknown): string | null {
  switch (rule.kind) {
    case "number":
      return describeNumberIssue(rule, value);
    case "boolean":
      return typeof value === "boolean" ? null : "must be true or false";
    case "color":
      return describeColorIssue(value);
    case "text":
      return describeTextIssue(rule, value);
    case "enum":
      return describeEnumIssue(rule, value);
  }
}

function findPropIssue(raw: JsonRecord, path: string): SpecIssue | null {
  const issues = Object.entries(raw).flatMap(([key, value]) => {
    if (!isAgentPropKey(key)) {
      return [
        invalid(
          `${path}.${key}`,
          "isn't an editable prop (see pixelkit://docs/node-schema)",
        ),
      ];
    }
    const message = describeRuleIssue(AGENT_PROP_RULES[key], value);
    return message === null ? [] : [invalid(`${path}.${key}`, message)];
  });
  return issues[0] ?? null;
}

function isPropPatch(raw: JsonRecord): raw is AgentPropPatch {
  return Object.entries(raw).every(
    ([key, value]) =>
      isAgentPropKey(key) &&
      describeRuleIssue(AGENT_PROP_RULES[key], value) === null,
  );
}

function readVariableEntry(
  key: string,
  value: unknown,
  path: string,
): AgentVariableRef | SpecIssue {
  if (!isBindableProp(key)) {
    return invalid(
      `${path}.${key}`,
      "can't take a variable; only fillColor, strokeColor, radius, gap, padding and textStyle can (see pixelkit://docs/node-schema)",
    );
  }
  const ref = readVariableRefValue(value);
  return ref === null
    ? invalid(
        `${path}.${key}.var`,
        "must be a variable id or name from list_variables, or null to unbind",
      )
    : { prop: key, variable: ref.variable };
}

function splitVariableRefs(raw: JsonRecord, path: string): SplitProps {
  return Object.entries(raw).reduce<SplitProps>(
    (split, [key, value]) => {
      if (split.kind === "invalid") return split;
      if (!isVariableRefShape(value)) {
        return key === TEXT_STYLE_KEY
          ? invalid(
              `${path}.${key}`,
              'must be { "var": "<text style variable>" }; set fontFamily, fontSize and fontWeight for a literal style',
            )
          : { ...split, literal: { ...split.literal, [key]: value } };
      }
      const entry = readVariableEntry(key, value, path);
      return "kind" in entry
        ? entry
        : { ...split, variables: [...split.variables, entry] };
    },
    { kind: "ok", literal: {}, variables: [] },
  );
}

export function parsePropPatch(raw: unknown, path: string): PropPatchResult {
  if (raw === null || raw === undefined) {
    return { kind: "ok", patch: {}, variables: [] };
  }
  if (!isRecord(raw)) return invalid(path, "must be an object of props");
  const split = splitVariableRefs(raw, path);
  if (split.kind === "invalid") return split;
  if (isPropPatch(split.literal)) {
    return {
      kind: "ok",
      patch: { ...split.literal },
      variables: split.variables,
    };
  }
  return (
    findPropIssue(split.literal, path) ?? invalid(path, "has an invalid prop")
  );
}

function readSourceId(value: unknown): string | null {
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_SOURCE_ID_LENGTH
    ? value
    : null;
}

function parseImageSource(
  raw: unknown,
  kind: AgentNodeKind,
  path: string,
): SourceResult<AgentImageSource> {
  const isMissing = raw === null || raw === undefined;
  if (kind !== "IMAGE") {
    return isMissing
      ? { kind: "ok", source: null }
      : invalid(`${path}.image`, "is only allowed on IMAGE layers");
  }
  const assetId = isRecord(raw) ? readSourceId(raw.assetId) : null;
  return assetId === null
    ? invalid(
        `${path}.image`,
        "must be { assetId } with an assetId from list_assets",
      )
    : { kind: "ok", source: { assetId } };
}

function parseIconSource(
  raw: unknown,
  kind: AgentNodeKind,
  path: string,
): SourceResult<AgentIconSource> {
  const isMissing = raw === null || raw === undefined;
  if (kind !== "ICON") {
    return isMissing
      ? { kind: "ok", source: null }
      : invalid(`${path}.icon`, "is only allowed on ICON layers");
  }
  const catalogId = isRecord(raw) ? readSourceId(raw.catalogId) : null;
  const name = isRecord(raw) ? readSourceId(raw.name) : null;
  const variant = isRecord(raw)
    ? (readSourceId(raw.variant) ?? DEFAULT_ICON_VARIANT)
    : DEFAULT_ICON_VARIANT;
  return catalogId === null || name === null
    ? invalid(
        `${path}.icon`,
        "must be { catalogId, name, variant } from search_icons",
      )
    : { kind: "ok", source: { catalogId, name, variant } };
}

function readName(raw: unknown): string | null {
  return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
}

export function withIconColor(patch: AgentPropPatch): AgentPropPatch {
  return patch.fillColor === undefined || patch.strokeColor !== undefined
    ? patch
    : { ...patch, strokeColor: patch.fillColor };
}

function completeProps(
  kind: AgentNodeKind,
  name: string | null,
  patch: AgentPropPatch,
): NodeProps {
  return {
    ...DEFAULT_NODE_PROPS,
    ...KIND_DEFAULTS[kind],
    ...(kind === "ICON" ? withIconColor(patch) : patch),
    label: name ?? KIND_LABELS[kind],
  };
}

interface ParsedChildren {
  readonly drafts: readonly NodeDraft[];
  readonly issue: SpecIssue | null;
}

function parseChildren(
  raw: readonly unknown[],
  path: string,
  depth: number,
): ParsedChildren {
  return raw.reduce<ParsedChildren>(
    (parsed, child, index) => {
      if (parsed.issue !== null) return parsed;
      const result = parseAt(child, `${path}.children.${index}`, depth + 1);
      return result.kind === "ok"
        ? { drafts: [...parsed.drafts, result.draft], issue: null }
        : { drafts: parsed.drafts, issue: result };
    },
    { drafts: [], issue: null },
  );
}

type ChildrenResult =
  | { readonly kind: "ok"; readonly children: readonly unknown[] }
  | SpecIssue;

function readChildren(
  raw: JsonRecord,
  kind: AgentNodeKind,
  path: string,
): ChildrenResult {
  const rawChildren =
    raw.children === null || raw.children === undefined ? [] : raw.children;
  if (!Array.isArray(rawChildren)) {
    return invalid(`${path}.children`, "must be a list of layers");
  }
  if (rawChildren.length > 0 && kind !== "FRAME") {
    return invalid(`${path}.children`, "only FRAME layers can have children");
  }
  return { kind: "ok", children: rawChildren };
}

function findTextStyleIssue(
  kind: AgentNodeKind,
  variables: readonly AgentVariableRef[],
  path: string,
): SpecIssue | null {
  const hasTextStyle = variables.some((ref) => ref.prop === TEXT_STYLE_KEY);
  return kind !== "TEXT" && hasTextStyle
    ? invalid(
        `${path}.props.${TEXT_STYLE_KEY}`,
        "only TEXT layers take a text style variable",
      )
    : null;
}

interface LayerParts {
  readonly patch: Extract<PropPatchResult, { kind: "ok" }>;
  readonly image: AgentImageSource | null;
  readonly icon: AgentIconSource | null;
}

type LayerPartsResult =
  | { readonly kind: "ok"; readonly parts: LayerParts }
  | SpecIssue;

function parseLayerParts(
  raw: JsonRecord,
  kind: AgentNodeKind,
  path: string,
): LayerPartsResult {
  const patch = parsePropPatch(raw.props, `${path}.props`);
  if (patch.kind === "invalid") return patch;
  const image = parseImageSource(raw.image, kind, path);
  if (image.kind === "invalid") return image;
  const icon = parseIconSource(raw.icon, kind, path);
  if (icon.kind === "invalid") return icon;
  return {
    kind: "ok",
    parts: { patch, image: image.source, icon: icon.source },
  };
}

function buildDraft(
  raw: JsonRecord,
  kind: AgentNodeKind,
  parts: LayerParts,
  children: readonly NodeDraft[],
): NodeDraft {
  const { patch } = parts;
  const name = readName(raw.name) ?? readName(patch.patch.label);
  return {
    kind,
    name,
    patch: patch.patch,
    props: completeProps(kind, name, patch.patch),
    image: parts.image,
    icon: parts.icon,
    variables: (kind === "ICON"
      ? withIconVariableRefs(patch.variables)
      : patch.variables
    ).filter((ref) => ref.variable !== null),
    children,
  };
}

function parseLayer(
  raw: JsonRecord,
  kind: AgentNodeKind,
  path: string,
  depth: number,
): NodeSpecResult {
  const parts = parseLayerParts(raw, kind, path);
  if (parts.kind === "invalid") return parts;
  const rawChildren = readChildren(raw, kind, path);
  if (rawChildren.kind === "invalid") return rawChildren;
  const textIssue = findTextStyleIssue(kind, parts.parts.patch.variables, path);
  if (textIssue !== null) return textIssue;
  const children = parseChildren(rawChildren.children, path, depth);
  if (children.issue !== null) return children.issue;
  return {
    kind: "ok",
    draft: buildDraft(raw, kind, parts.parts, children.drafts),
  };
}

function parseAt(raw: unknown, path: string, depth: number): NodeSpecResult {
  if (depth > MAX_NODE_SPEC_DEPTH) {
    return invalid(path, `nests deeper than ${MAX_NODE_SPEC_DEPTH} levels`);
  }
  if (!isRecord(raw)) return invalid(path, "must be a layer object");
  if (!isAgentNodeKind(raw.kind)) {
    return invalid(
      `${path}.kind`,
      `must be one of ${AGENT_NODE_KINDS.join(", ")}`,
    );
  }
  return parseLayer(raw, raw.kind, path, depth);
}

export function parseNodeSpec(raw: unknown, path: string): NodeSpecResult {
  return parseAt(raw, path, 1);
}

export function countDraftNodes(draft: NodeDraft): number {
  return draft.children.reduce(
    (total, child) => total + countDraftNodes(child),
    1,
  );
}

export function iconSourceKey(icon: AgentIconSource): string {
  return `${icon.catalogId}:${icon.name}:${icon.variant}`;
}

export interface DraftSources {
  readonly assetIds: readonly string[];
  readonly icons: readonly AgentIconSource[];
}

function collectFrom(draft: NodeDraft): DraftSources {
  const nested = draft.children.map(collectFrom);
  return {
    assetIds: [
      ...(draft.image === null ? [] : [draft.image.assetId]),
      ...nested.flatMap((sources) => sources.assetIds),
    ],
    icons: [
      ...(draft.icon === null ? [] : [draft.icon]),
      ...nested.flatMap((sources) => sources.icons),
    ],
  };
}

export function collectDraftSources(
  drafts: readonly NodeDraft[],
): DraftSources {
  const all = drafts.map(collectFrom);
  const assetIds = all.flatMap((sources) => sources.assetIds);
  const icons = all.flatMap((sources) => sources.icons);
  return {
    assetIds: assetIds.filter((id, index) => assetIds.indexOf(id) === index),
    icons: icons.filter(
      (icon, index) =>
        icons.findIndex(
          (other) => iconSourceKey(other) === iconSourceKey(icon),
        ) === index,
    ),
  };
}
