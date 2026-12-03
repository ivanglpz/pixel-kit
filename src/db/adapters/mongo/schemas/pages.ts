import { Schema, type Types } from "mongoose";
import { registerModel } from "./registerModel";

interface PageSchemaType {
  projectId: Types.ObjectId;
  pageId: string;
  name: string;
  color: string;
  isVisible: boolean;
  viewport: {
    scale: { x: number; y: number };
    position: { x: number; y: number };
  };
  variableModeId: string | null;
  role: string | null;
  rootIds: string[];
  order: number;
}

const PageSchema = new Schema(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "projects",
      required: true,
    },
    pageId: { type: String, required: true },
    name: { type: String, required: true },
    color: { type: String, required: true },
    isVisible: { type: Boolean, required: true },
    viewport: { type: Schema.Types.Mixed, required: true },
    variableModeId: { type: String, default: null },
    role: { type: String },
    rootIds: { type: [String], default: [] },
    order: { type: Number, required: true },
  },
  { versionKey: false },
);

PageSchema.index({ projectId: 1, pageId: 1 }, { unique: true });

export const Page = registerModel<PageSchemaType>("pages", () => PageSchema);
