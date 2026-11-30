import type { Route } from "next";

const SAFE_NEXT_PATTERN = /^\/app(?:\/[A-Za-z0-9._~\-/]*)?(?:\?[^\\#\s]*)?$/;

export function safeNext(value: unknown): Route | null {
  if (typeof value !== "string") return null;
  if (value.startsWith("//") || value.includes("\\")) return null;
  if (value.split("/").includes("..")) return null;
  return SAFE_NEXT_PATTERN.test(value) ? (value as Route) : null;
}
