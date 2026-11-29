import { CURRENT_SCHEMA_VERSION } from "@/editor/document";
import type { MODE } from "./types";
import type { Types } from "mongoose";
import mongoose, { Schema } from "mongoose";

export type ProjectRole = "developer" | "designer" | "qa" | "viewer";

export interface IProjectMember {
  user: Types.ObjectId;
  role: ProjectRole;
}

export type ProjectStorage = "legacy" | "nodes";

export const PUBLIC_PROJECTS_INDEX_NAME = "organization_public_recent";

type ProjectSchema = {
  _id: string;
  name: string;
  organization: Types.ObjectId;
  createdBy: Types.ObjectId;
  data: string;
  previewUrl: string;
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
    data: {
      type: String,
      default: JSON.stringify({
        DESIGN_MODE: {
          LIST: [],
        },
      }),
    },
    previewUrl: { type: String, default: "./default_bg.png" },
    version: { type: Number, default: 1 },
    rev: { type: Number, default: 0 },
    lastChangeId: { type: String, default: null },
    storage: { type: String, enum: ["legacy", "nodes"], default: "legacy" },
    schemaVersion: { type: Number, default: CURRENT_SCHEMA_VERSION },
    currentPageId: { type: String, default: null },
    mode: { type: String, default: "DESIGN_MODE" },
  },
  { timestamps: true },
);

ProjectSchema.index({ organization: 1, updatedAt: -1 });
ProjectSchema.index(
  { organization: 1, isPublic: 1, updatedAt: -1, _id: -1 },
  { name: PUBLIC_PROJECTS_INDEX_NAME },
);

export const Project =
  mongoose.models.projects ||
  mongoose.model<ProjectSchema>("projects", ProjectSchema);
