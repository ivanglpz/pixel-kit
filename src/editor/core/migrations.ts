import { NODE_KINDS } from "./types";

export const PROJECT_MODE = "DESIGN_MODE";
export const BASE_SCHEMA_VERSION = 3;
export const COMPONENTS_SCHEMA_VERSION = 4;
export const CURRENT_SCHEMA_VERSION = COMPONENTS_SCHEMA_VERSION;

export function schemaVersionFor(hasComponents: boolean): number {
  return hasComponents ? COMPONENTS_SCHEMA_VERSION : BASE_SCHEMA_VERSION;
}

type JsonRecord = Readonly<Record<string, unknown>>;

interface Migration {
  readonly from: number;
  readonly migrate: (raw: JsonRecord) => JsonRecord;
}

const SVG_DATA_URL_PREFIX = "data:image/svg+xml;charset=utf-8,";

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readVisibleRecords(value: unknown): readonly JsonRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).filter((item) => item.visible === true);
}

function readColor(item: JsonRecord | null): { readonly color: string } | null {
  return item !== null && typeof item.color === "string"
    ? { color: item.color }
    : null;
}

function isSvgImage(image: unknown): boolean {
  return (
    isRecord(image) &&
    typeof image.src === "string" &&
    image.src.startsWith(SVG_DATA_URL_PREFIX)
  );
}

function isKnownKind(tool: unknown): boolean {
  return NODE_KINDS.some((kind) => kind === tool);
}

function optionalProp(key: string, value: unknown): JsonRecord {
  return value === null ? {} : { [key]: value };
}

function colorOf(item: JsonRecord | null): string | null {
  const read = readColor(item);
  return read === null ? null : read.color;
}

function legacyImage(fills: unknown): unknown {
  const imageFill =
    readVisibleRecords(fills).find((item) => item.type === "image") ?? null;
  return imageFill === null ? null : imageFill.image;
}

function legacyIconTool(image: unknown, tool: unknown): JsonRecord {
  return isSvgImage(image) && isKnownKind(tool) ? { tool: "ICON" } : {};
}

function flattenLegacyStyles(state: JsonRecord): JsonRecord {
  const { fills, strokes, effects, ...rest } = state;
  const image = legacyImage(fills);
  return {
    ...rest,
    ...optionalProp(
      "fillColor",
      colorOf(
        readVisibleRecords(fills).find((item) => item.type === "fill") ?? null,
      ),
    ),
    ...optionalProp(
      "strokeColor",
      colorOf(readVisibleRecords(strokes)[0] ?? null),
    ),
    ...optionalProp(
      "shadowColor",
      colorOf(
        readVisibleRecords(effects).find((item) => item.type === "shadow") ??
          null,
      ),
    ),
    ...optionalProp("image", image),
    ...legacyIconTool(image, rest.tool),
  };
}

function migrateShapeV1(shape: unknown): unknown {
  if (!isRecord(shape) || !isRecord(shape.state)) return shape;
  const state = flattenLegacyStyles(shape.state);
  return {
    ...shape,
    state: Array.isArray(state.children)
      ? { ...state, children: state.children.map(migrateShapeV1) }
      : state,
  };
}

function migratePageV1(page: unknown): unknown {
  if (!isRecord(page) || !isRecord(page.SHAPES)) return page;
  const { LIST } = page.SHAPES;
  if (!Array.isArray(LIST)) return page;
  return {
    ...page,
    SHAPES: { ...page.SHAPES, LIST: LIST.map(migrateShapeV1) },
  };
}

function migrateV1ToV2(raw: JsonRecord): JsonRecord {
  const modeData = raw[PROJECT_MODE];
  if (!isRecord(modeData) || !Array.isArray(modeData.LIST)) return raw;
  return {
    ...raw,
    [PROJECT_MODE]: { ...modeData, LIST: modeData.LIST.map(migratePageV1) },
  };
}

function migrateV2ToV3(raw: JsonRecord): JsonRecord {
  return raw;
}

function migrateV3ToV4(raw: JsonRecord): JsonRecord {
  return raw;
}

const MIGRATIONS: readonly Migration[] = [
  { from: 1, migrate: migrateV1ToV2 },
  { from: 2, migrate: migrateV2ToV3 },
  { from: 3, migrate: migrateV3ToV4 },
];

export function migrateProject(
  raw: JsonRecord,
  fromVersion: number,
): JsonRecord {
  return MIGRATIONS.filter((migration) => migration.from >= fromVersion)
    .toSorted((first, second) => first.from - second.from)
    .reduce((current, migration) => migration.migrate(current), raw);
}
