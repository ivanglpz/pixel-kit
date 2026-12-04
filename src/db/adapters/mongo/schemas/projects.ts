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

export const GUEST_IMPORT_INDEX_NAME = "created_by_guest_import";

type ProjectSchema = {
  _id: Types.ObjectId;
  name: string;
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
};

const ProjectSchema = new Schema(
  {
    name: { type: String, required: true },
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
  },
  { timestamps: true },
);

ProjectSchema.index({ organization: 1, updatedAt: -1 });
ProjectSchema.index(
  { organization: 1, isPublic: 1, updatedAt: -1, _id: -1 },
  { name: PUBLIC_PROJECTS_INDEX_NAME },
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
