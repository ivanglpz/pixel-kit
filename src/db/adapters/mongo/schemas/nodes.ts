import { Schema, type Types } from "mongoose";
import { registerModel } from "./registerModel";

interface NodeSchemaType {
  projectId: Types.ObjectId;
  pageId: string;
  nodeId: string;
  kind: string;
  parentId: string | null;
  children: string[];
  props: Record<string, unknown>;
}

const NodeSchema = new Schema(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "projects",
      required: true,
    },
    pageId: { type: String, required: true },
    nodeId: { type: String, required: true },
    kind: { type: String, required: true },
    parentId: { type: String, default: null },
    children: { type: [String], default: [] },
    props: { type: Schema.Types.Mixed, required: true },
  },
  { versionKey: false, minimize: false },
);

NodeSchema.index({ projectId: 1, nodeId: 1 }, { unique: true });
NodeSchema.index({ projectId: 1, pageId: 1 });

export const Node = registerModel<NodeSchemaType>("nodes", () => NodeSchema);
