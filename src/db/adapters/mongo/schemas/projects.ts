import { BASE_SCHEMA_VERSION } from "@/editor/document";
import type { MODE } from "@/domain/types";
import type { Types } from "mongoose";
import { Schema } from "mongoose";
import { registerModel } from "./registerModel";

export type ProjectRole = "developer" | "designer" | "qa" | "viewer";

export interface IProjectMember {
  user: Types.ObjectId;
  role: ProjectRole;
}

export type ProjectStorage = "legacy" | "nodes";

export const PUBLIC_PROJECTS_INDEX_NAME = "organization_public_recent";

export const PROJECT_SLUG_INDEX_NAME = "organization_slug_unique";

export const GUEST_IMPORT_INDEX_NAME = "created_by_guest_import";

type ProjectSchema = {
  _id: Types.ObjectId;
  name: string;
  slug: string | null;
  organization: Types.ObjectId;
  createdBy: Types.ObjectId;
  previewUrl: string;
  coverPageId: string | null;
  createdAt: Date;
  updatedAt: Date;
  version: number;
  rev: number;
  lastChangeId: string | null;
  storage: ProjectStorage;
  schemaVersion: number;
  currentPageId: string | null;
  mode: MODE;
  isPublic: boolean;
  guestImportId: string | null;
  prompt: string;
};

const ProjectSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, default: null },
    organization: {
      type: Schema.Types.ObjectId,
      ref: "organizations",
      required: true,
    },
    isPublic: { type: Boolean, required: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "users", required: true },
    previewUrl: { type: String, default: "./default_bg.png" },
    coverPageId: { type: String, default: null },
    version: { type: Number, default: 1 },
    rev: { type: Number, default: 0 },
    lastChangeId: { type: String, default: null },
    storage: { type: String, enum: ["legacy", "nodes"], default: "nodes" },
    schemaVersion: { type: Number, default: BASE_SCHEMA_VERSION },
    currentPageId: { type: String, default: null },
    mode: { type: String, default: "DESIGN_MODE" },
    guestImportId: { type: String, default: null },
    prompt: { type: String, default: "" },
  },
  { timestamps: true },
);

ProjectSchema.index({ organization: 1, updatedAt: -1 });
ProjectSchema.index(
  { organization: 1, isPublic: 1, updatedAt: -1, _id: -1 },
  { name: PUBLIC_PROJECTS_INDEX_NAME },
);

ProjectSchema.index(
  { organization: 1, slug: 1 },
  {
    name: PROJECT_SLUG_INDEX_NAME,
    unique: true,
    partialFilterExpression: { slug: { $type: "string" } },
  },
);

ProjectSchema.index(
  { createdBy: 1, guestImportId: 1 },
  {
    name: GUEST_IMPORT_INDEX_NAME,
    unique: true,
    partialFilterExpression: { guestImportId: { $type: "string" } },
  },
);

export const Project = registerModel<ProjectSchema>(
  "projects",
  () => ProjectSchema,
);
