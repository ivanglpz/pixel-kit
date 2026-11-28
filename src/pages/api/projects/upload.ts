import { withAuth } from "@/db/middleware/auth";
import { PhotoSchema } from "@/db/schemas/photos";
import { Project } from "@/db/schemas/projects";
import type { UploadApiOptions } from "cloudinary";
import { v2 as cloudinary } from "cloudinary";
import type { NextApiRequest, NextApiResponse } from "next";
import { parseMultipartForm } from "@/utils/parse-form";

export const config = {
  api: {
    bodyParser: false,
  },
};

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

type ResponseData = { message: string; data: unknown } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const parsedForm = await parseMultipartForm(req);
    if (parsedForm.kind === "failed") {
      console.error(parsedForm.error);
      return res.status(500).json({ error: "Error parsing form data" });
    }
    const { fields, files } = parsedForm;

    const file = files.image?.[0];

    if (!file) {
      return res.status(400).json({ error: "No image file found" });
    }

    const projectId = fields.projectId?.[0] || fields.projectId;
    if (!projectId) {
      return res.status(400).json({ error: "Missing projectId" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const maxSizeInBytes = 1 * 1024 * 1024;
    if (file.size && file.size > maxSizeInBytes) {
      return res.status(400).json({
        error: "Image exceeds maximum size of 1MB",
      });
    }
    try {
      const payload: UploadApiOptions = {
        use_filename: true,
        unique_filename: false,
        overwrite: true,
        folder: `app/pixelkit/projects/${projectId}/photos`,
        resource_type: "image",
      };

      const result = await cloudinary.uploader.upload(file.filepath, payload);

      const cacheBust = Date.now();
      const urlWithCache = `${result.secure_url}?v=${cacheBust}`;

      const newPhoto = await PhotoSchema.create({
        projectId: project._id,

        name: file.originalFilename ?? result.original_filename,
        url: urlWithCache,
        secureUrl: result.secure_url,
        mimeType: file.mimetype ?? `image/${result.format}`,
        format: result.format,
        size: result.bytes,
        width: result.width,
        height: result.height,
        folder: payload.folder,

        createdBy: req.userId,
        type: "PUBLIC",

        cloudinaryPublicId: result.public_id,
        cloudinaryAssetId: result.asset_id,
        cloudinaryResourceType: result.resource_type,
        cloudinaryVersion: result.version,
        cloudinarySignature: result.signature,
        cloudinaryOriginalFilename: result.original_filename,
        cloudinaryAccessMode: result.access_mode,
        cloudinaryEtag: result.etag,
        tags: result.tags ?? [],
        colors: result.colors,
        metadata: result.metadata,
        context: result.context,
      });

      return res.status(201).json({
        message: "Image uploaded successfully",
        data: {
          url: newPhoto.url,
          width: newPhoto.width,
          height: newPhoto.height,
          name: newPhoto.name,
        },
      });
    } catch (uploadError) {
      console.error(uploadError);
      return res
        .status(500)
        .json({ error: "Error uploading image to Cloudinary" });
    }
  } catch (error) {
    console.error("Error in photo upload handler:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
