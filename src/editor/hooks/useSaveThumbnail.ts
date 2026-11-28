import { uploadPhotoPreview } from "@/services/photo";
import { updateProjectPreview } from "@/services/projects";
import { optimizeImageFile } from "@/utils/opt-img";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentPage } from "../core/document";
import type { EditorCore } from "../core/session";
import { rasterizeActive } from "../canvas/activeRenderer";
import {
  PROJECT_QUERY_KEY,
  PROJECTS_ORGS_QUERY_KEY,
  type ProjectDetail,
} from "./useProject";

const THUMBNAIL_PIXEL_RATIO = 0.3;
const THUMBNAIL_MARGIN = 40;
const THUMBNAIL_QUALITY = 25;

interface SaveThumbnailVariables {
  readonly projectId: string;
  readonly core: EditorCore;
}

export function useSaveThumbnail() {
  const queryClient = useQueryClient();

  return useMutation({
    scope: { id: "project-thumbnail" },
    mutationFn: async ({ projectId, core }: SaveThumbnailVariables) => {
      const saved = queryClient.getQueryData<ProjectDetail>([
        PROJECT_QUERY_KEY,
        projectId,
      ]);
      const page = getCurrentPage(core.getSnapshot().doc);
      if (saved === undefined || page === null || page.rootIds.length === 0) {
        return null;
      }

      const blob = await rasterizeActive({
        rootIds: page.rootIds,
        pixelRatio: THUMBNAIL_PIXEL_RATIO,
        margin: THUMBNAIL_MARGIN,
      });
      const formData = new FormData();
      formData.append(
        "image",
        await optimizeImageFile({
          file: new File([blob], "preview.png", { type: blob.type }),
          quality: THUMBNAIL_QUALITY,
        }),
      );
      formData.append("projectId", projectId);
      const uploaded = await uploadPhotoPreview(formData);

      await updateProjectPreview({
        _id: projectId,
        name: saved.summary.name,
        isPublic: saved.summary.isPublic,
        previewUrl: uploaded.url,
      });
      return uploaded.url;
    },
    onSuccess: (previewUrl, { projectId }) => {
      if (previewUrl === null) return;
      queryClient.invalidateQueries({ queryKey: [PROJECTS_ORGS_QUERY_KEY] });
      queryClient.setQueryData<ProjectDetail>(
        [PROJECT_QUERY_KEY, projectId],
        (previous) =>
          previous === undefined
            ? previous
            : { ...previous, summary: { ...previous.summary, previewUrl } },
      );
    },
    onError: (error) => console.error("The thumbnail couldn't be saved", error),
  });
}
