import type { Types } from "mongoose";
import { Schema } from "mongoose";
import type { ShareSlugKind } from "@/domain/share-slug";
import { registerModel } from "./registerModel";

export const SHARE_SLUG_INDEX_NAME = "kind_scope_slug_unique";

export const SHARE_SLUG_TARGET_INDEX_NAME = "kind_target";

export interface ShareSlugDocument {
  _id: Types.ObjectId;
  kind: ShareSlugKind;
  scope: string;
  slug: string;
  targetId: Types.ObjectId;
  createdAt: Date;
}

const ShareSlugSchema = new Schema<ShareSlugDocument>({
  kind: { type: String, enum: ["organization", "project"], required: true },
  scope: { type: String, default: "" },
  slug: { type: String, required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  createdAt: { type: Date, default: () => new Date() },
});

ShareSlugSchema.index(
  { kind: 1, scope: 1, slug: 1 },
  { name: SHARE_SLUG_INDEX_NAME, unique: true },
);
ShareSlugSchema.index(
  { kind: 1, targetId: 1 },
  { name: SHARE_SLUG_TARGET_INDEX_NAME },
);

export const ShareSlug = registerModel<ShareSlugDocument>(
  "share_slugs",
  () => ShareSlugSchema,
);
