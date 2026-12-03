import type { ImageRef } from "../types";
import {
  COMPONENT_STATUSES,
  PAGE_ROLES,
  type ComponentRole,
  type InstanceOverride,
  type InstanceRef,
  type PageRole,
  type VariantProperty,
  type VariantValue,
} from "./types";

type JsonRecord = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asStrings(value: unknown): readonly string[] | null {
  if (!Array.isArray(value)) return null;
  const items = value.filter(
    (item): item is string => typeof item === "string",
  );
  return items.length === value.length ? items : null;
}

function readList<T>(
  value: unknown,
  read: (item: unknown) => T | null,
): readonly T[] | null {
  if (!Array.isArray(value)) return null;
  const items = value.flatMap((item) => {
    const parsed = read(item);
    return parsed === null ? [] : [parsed];
  });
  return items.length === value.length ? items : null;
}

function readVariantValue(value: unknown): VariantValue | null {
  if (!isRecord(value)) return null;
  const property = asString(value.property);
  const option = asString(value.value);
  return property === null || option === null
    ? null
    : { property, value: option };
}

function readVariantProperty(value: unknown): VariantProperty | null {
  if (!isRecord(value)) return null;
  const name = asString(value.name);
  const values = asStrings(value.values);
  const defaultValue = asString(value.defaultValue);
  if (name === null || values === null || defaultValue === null) return null;
  return { name, values, defaultValue };
}

export function readComponentRole(value: unknown): ComponentRole | null {
  if (!isRecord(value)) return null;
  const status =
    COMPONENT_STATUSES.find((option) => option === value.status) ?? null;
  if (status === null) return null;
  if (value.kind === "component") {
    const variant = readList(value.variant, readVariantValue);
    return variant === null ? null : { kind: "component", status, variant };
  }
  if (value.kind === "set") {
    const properties = readList(value.properties, readVariantProperty);
    return properties === null ? null : { kind: "set", status, properties };
  }
  return null;
}

function readImageRef(value: unknown): ImageRef | null {
  if (!isRecord(value)) return null;
  const src = asString(value.src);
  const name = asString(value.name);
  if (src === null || name === null) return null;
  if (typeof value.width !== "number" || typeof value.height !== "number") {
    return null;
  }
  return { src, name, width: value.width, height: value.height };
}

function readImageOverride(
  path: string,
  raw: unknown,
): InstanceOverride | null {
  const image = readImageRef(raw);
  return image === null ? null : { path, prop: "image", value: image };
}

function readTextOverride(path: string, raw: unknown): InstanceOverride | null {
  return typeof raw === "string" ? { path, prop: "text", value: raw } : null;
}

function readColorOverride(
  path: string,
  prop: "fillColor" | "strokeColor",
  raw: unknown,
): InstanceOverride | null {
  return typeof raw === "string" ? { path, prop, value: raw } : null;
}

function readVisibleOverride(
  path: string,
  raw: unknown,
): InstanceOverride | null {
  return typeof raw === "boolean"
    ? { path, prop: "visible", value: raw }
    : null;
}

function readSizeOverride(
  path: string,
  prop: "width" | "height",
  raw: unknown,
): InstanceOverride | null {
  return path === "" && typeof raw === "number" && Number.isFinite(raw)
    ? { path: "", prop, value: raw }
    : null;
}

function readOverrideValue(
  path: string,
  prop: unknown,
  raw: unknown,
): InstanceOverride | null {
  switch (prop) {
    case "text":
      return readTextOverride(path, raw);
    case "image":
      return readImageOverride(path, raw);
    case "fillColor":
    case "strokeColor":
      return readColorOverride(path, prop, raw);
    case "visible":
      return readVisibleOverride(path, raw);
    case "width":
    case "height":
      return readSizeOverride(path, prop, raw);
    default:
      return null;
  }
}

function readOverride(value: unknown): InstanceOverride | null {
  if (!isRecord(value)) return null;
  const path = asString(value.path);
  if (path === null) return null;
  return readOverrideValue(path, value.prop, value.value);
}

export function readInstanceRef(value: unknown): InstanceRef | null {
  if (!isRecord(value)) return null;
  const componentId = asString(value.componentId);
  const overrides = readList(value.overrides, readOverride);
  if (componentId === null || overrides === null) return null;
  return { componentId, overrides };
}

export function readPageRole(value: unknown): PageRole {
  return PAGE_ROLES.find((role) => role === value) ?? "canvas";
}
