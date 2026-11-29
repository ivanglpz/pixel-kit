import { z } from "zod";

export const MAX_LIST_LIMIT = 50;
export const DEFAULT_LIST_LIMIT = 20;
export const MAX_TREE_NODES = 1500;
export const DEFAULT_TREE_NODES = 500;
export const MAX_TREE_DEPTH = 20;
export const MAX_TREE_CHARS = 60_000;
export const MAX_NODE_IDS = 100;
const MAX_ID_LENGTH = 64;
const MAX_QUERY_LENGTH = 100;

export const idSchema = z.string().trim().min(1).max(MAX_ID_LENGTH);

export const projectIdSchema = idSchema.describe(
  "Project id from list_projects",
);

export const pageIdSchema = idSchema.describe("Page id from get_project");

export const organizationIdSchema = idSchema.describe(
  "Organization id from list_organizations",
);

export const querySchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_QUERY_LENGTH)
  .nullable()
  .default(null);

export function limitSchema(max: number, fallback: number) {
  return z.number().int().min(1).max(max).default(fallback);
}
