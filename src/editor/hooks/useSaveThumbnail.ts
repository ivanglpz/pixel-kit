import { uploadPhotoPreview } from "@/services/photo";
import { updateProject } from "@/services/projects";
import { optimizeImageFile } from "@/utils/opt-img";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentPage } from "../bridge/pure-core";
import type { EditorCore } from "../core/session";
import { rasterizeActive } from "../canvas/activeRenderer";
import {
  PROJECT_QUERY_KEY,
  PROJECTS_ORGS_QUERY_KEY,
  type ProjectDetail,
} from "./useProject";
import { reportError } from "@/utils/report-error";

const THUMBNAIL_PIXEL_RATIO = 0.3;
const THUMBNAIL_MARGIN = 40;
const THUMBNAIL_MAX_SIDE = 1024;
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
      const page = getCurrentPage(core.getSnapshot().doc);
      if (page === null || page.rootIds.length === 0) return null;

      const blob = await rasterizeActive(core, {
        rootIds: page.rootIds,
        pixelRatio: THUMBNAIL_PIXEL_RATIO,
        margin: THUMBNAIL_MARGIN,
        maxSide: THUMBNAIL_MAX_SIDE,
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

      await updateProject({ _id: projectId, previewUrl: uploaded.url });
      return uploaded.url;
    },
    onSuccess: (previewUrl, { projectId }) => {
      if (previewUrl === null) return;
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
      queryClient.setQueryData<ProjectDetail>(
        [PROJECT_QUERY_KEY, projectId],
        (previous) =>
          previous === undefined
            ? previous
            : { ...previous, summary: { ...previous.summary, previewUrl } },
      );
    },
    onError: (error) => reportError("The thumbnail couldn't be saved", error),
  });
}
