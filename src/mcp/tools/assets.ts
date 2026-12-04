import { z } from "zod";
import type { AgentContext } from "@/db/accessTokens";
import { findProjectAssetAccess } from "@/db/assetAccess";
import { searchOrganizationAssets } from "@/db/assets";
import { uploadProjectAssetBytes } from "@/db/assetBytes";
import { ASSET_MAX_BYTES } from "@/domain/assets";
import {
  OPTIMIZED_MAX_SIDE,
  remoteImageName,
} from "@/domain/image-optimization";
import {
  fetchOptimizedImage,
  parseRemoteImageUrl,
} from "@/editor/server-raster";
import { DEFAULT_CALL_COST, IMAGE_UPLOAD_CALL_COST } from "@/utils/rateLimit";
import { AgentToolError, defineTool } from "../define-tool";
import { toToon } from "../encode";
import {
  isOrganizationAllowed,
  projectNotFound,
  requireProjectAccess,
} from "../project-context";
import {
  DEFAULT_LIST_LIMIT,
  limitSchema,
  MAX_LIST_LIMIT,
  MAX_NAME_LENGTH,
  projectIdSchema,
  querySchema,
} from "../schemas";

const MAX_URL_LENGTH = 2048;
const MAX_IMAGE_MEGABYTES = ASSET_MAX_BYTES / (1024 * 1024);

type FetchedImage = Awaited<ReturnType<typeof fetchOptimizedImage>>;
type UploadOutcome = Awaited<ReturnType<typeof uploadProjectAssetBytes>>;

function fetchError(
  fetched: Exclude<FetchedImage, { readonly kind: "ready" }>,
): AgentToolError {
  switch (fetched.kind) {
    case "download-failed":
      return new AgentToolError(
        "unreadable",
        `the image couldn't be downloaded (${fetched.detail}). Check the URL or try another image.`,
      );
    case "unsupported-type":
      return new AgentToolError(
        "invalid_input",
        "the URL isn't a PNG, JPEG, WebP or GIF image. Use a direct link to an image file, not a web page or SVG.",
      );
    case "too-large":
      return new AgentToolError(
        "too_large",
        `the image is too large: ${fetched.detail}. Use a smaller version.`,
      );
  }
}

function readyBytes(fetched: FetchedImage) {
  if (fetched.kind === "ready") return fetched.bytes;
  throw fetchError(fetched);
}

function uploadedAsset(outcome: UploadOutcome) {
  if (outcome.kind === "unsupported-type") {
    throw new AgentToolError(
      "invalid_input",
      "the storage didn't accept the image type. Use a PNG, JPEG, WebP or GIF image.",
    );
  }
  if (outcome.kind === "failed") {
    throw new AgentToolError(
      "unreadable",
      `the image storage failed (${outcome.reason}). Try again in a moment.`,
    );
  }
  return outcome.asset;
}

async function requireUploadAccess(ctx: AgentContext, projectId: string) {
  const found = await findProjectAssetAccess(ctx.userId, projectId);
  if (
    found.kind === "not-found" ||
    !isOrganizationAllowed(ctx, found.project.organizationId) ||
    found.access.kind !== "member"
  ) {
    throw projectNotFound(projectId);
  }
  if (!found.access.canWrite) {
    throw new AgentToolError(
      "forbidden",
      `your role can't upload images to project "${projectId}". Ask an owner or admin for access.`,
    );
  }
  return { project: found.project };
}

export const listAssetsTool = defineTool({
  name: "list_assets",
  access: "read",
  openWorld: false,
  idempotent: true,
  returnsUserContent: true,
  cost: DEFAULT_CALL_COST,
  title: "List image assets",
  description:
    "Lists the images already uploaded to the project's organization (assetId, name, width, height), newest first. Only these images can be placed in a design; add one from the internet with upload_image_from_url.",
  input: {
    projectId: projectIdSchema,
    query: querySchema.describe("Part of the image name, or null for all"),
    limit: limitSchema(MAX_LIST_LIMIT, DEFAULT_LIST_LIMIT),
  },
  run: async (ctx, input) => {
    const access = await requireProjectAccess(ctx, input.projectId, "view");
    const assets = await searchOrganizationAssets(
      access.organizationId,
      input.query,
      input.limit,
    );
    return { text: toToon({ assets }) };
  },
});

export const uploadImageFromUrlTool = defineTool({
  name: "upload_image_from_url",
  access: "write",
  openWorld: true,
  idempotent: false,
  returnsUserContent: false,
  cost: IMAGE_UPLOAD_CALL_COST,
  title: "Upload an image from a URL",
  description: `Downloads a public https PNG, JPEG, WebP or GIF image, optimizes it on the server (longest side up to ${OPTIMIZED_MAX_SIDE} px, recompressed to WebP under ${MAX_IMAGE_MEGABYTES} MB) and adds it to the project's organization assets. Returns assetId, name, width and height for an IMAGE layer's image.assetId in apply_operations. The URL must point straight to an image, not to a web page.`,
  input: {
    projectId: projectIdSchema,
    url: z
      .string()
      .trim()
      .min(1)
      .max(MAX_URL_LENGTH)
      .describe("Public https URL of the image file"),
    name: z
      .string()
      .trim()
      .min(1)
      .max(MAX_NAME_LENGTH)
      .nullable()
      .default(null)
      .describe("Asset name, or null to use the file name from the URL"),
  },
  run: async (ctx, input) => {
    const url = parseRemoteImageUrl(input.url);
    if (url === null) {
      throw new AgentToolError(
        "invalid_input",
        "url must be a public https URL without credentials or a custom port. Private, local and IP-only hosts are blocked.",
      );
    }

    const found = await requireUploadAccess(ctx, input.projectId);

    const bytes = readyBytes(await fetchOptimizedImage(url.href));
    const outcome = await uploadProjectAssetBytes({
      project: found.project,
      userId: ctx.userId,
      bytes,
      name: remoteImageName(url, input.name),
    });
    const asset = uploadedAsset(outcome);
    return {
      text: toToon({
        asset: {
          assetId: asset._id,
          name: asset.name,
          width: asset.width,
          height: asset.height,
        },
      }),
    };
  },
});
