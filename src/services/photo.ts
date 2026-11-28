import type { IPhoto } from "@/db/schemas/types";
import { api } from "./axios";

const UPLOAD_TIMEOUT_MS = 60_000;

type PhotoUploadResponse = Pick<IPhoto, "name" | "width" | "height" | "url">;

type UploadPhotoParams = {
  endpoint: "/projects/upload" | "/projects/preview";
  values: FormData;
};

const uploadPhotoBase = async ({
  endpoint,
  values,
}: UploadPhotoParams): Promise<PhotoUploadResponse> => {
  const response = await api.post<{ data: PhotoUploadResponse }>(
    endpoint,
    values,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: UPLOAD_TIMEOUT_MS,
    },
  );

  return response.data.data;
};

export const uploadPhoto = (values: FormData): Promise<PhotoUploadResponse> =>
  uploadPhotoBase({
    endpoint: "/projects/upload",
    values,
  });

export const uploadPhotoPreview = (
  values: FormData,
): Promise<PhotoUploadResponse> =>
  uploadPhotoBase({
    endpoint: "/projects/preview",
    values,
  });
