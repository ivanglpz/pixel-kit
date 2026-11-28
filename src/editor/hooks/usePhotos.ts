import type { IPhoto } from "@/db/schemas/types";
import { fetchListPhotosProject } from "@/services/photos";
import { skipToken, useQuery } from "@tanstack/react-query";

export type ProjectPhoto = Omit<IPhoto, "createdBy" | "folder" | "projectId">;

export const PROJECT_PHOTOS_QUERY_KEY = "list_photos_project";

export function usePhotos(projectId: string | null) {
  return useQuery({
    queryKey: [PROJECT_PHOTOS_QUERY_KEY, projectId],
    queryFn:
      projectId === null ? skipToken : () => fetchListPhotosProject(projectId),
  });
}
