import {
  updateProject,
  uploadProjectThumbnail,
} from "@/editor/services/project-document";
import { optimizeImageFile } from "@/utils/opt-img";
import { IMAGE_MAX_SIDE_PX } from "@/utils/image-optimize";
import { ASSET_MIME_TYPES } from "@/domain/assets";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCurrentPage,
  isPagePending,
  selectThumbnailRoots,
} from "@/editor/bridge/pure-core";
import type { EditorCore } from "@/editor/core/session";
import { rasterizeActive } from "@/editor/canvas/activeRenderer";
import { reportError } from "@/utils/report-error";
import { PROJECTS_ORGS_QUERY_KEY } from "@/hooks/useProjects";

const THUMBNAIL_WIDTH = 640;
const THUMBNAIL_HEIGHT = 400;
const THUMBNAIL_MAX_ZOOM = 2;
const THUMBNAIL_MARGIN = 24;

interface SaveThumbnailVariables {
  readonly projectId: string;
  readonly core: EditorCore;
}

function captureThumbnail(
  core: EditorCore,
  rootIds: readonly string[],
  background: string,
): Promise<Blob> {
  return rasterizeActive(core, {
    rootIds,
    margin: THUMBNAIL_MARGIN,
    size: {
      kind: "fit",
      width: THUMBNAIL_WIDTH,
      height: THUMBNAIL_HEIGHT,
      maxZoom: THUMBNAIL_MAX_ZOOM,
      background,
    },
  });
}

export function useSaveThumbnail() {
  const queryClient = useQueryClient();

  return useMutation({
    scope: { id: "project-thumbnail" },
    mutationFn: async ({ projectId, core }: SaveThumbnailVariables) => {
      const page = getCurrentPage(core.getSnapshot().doc);
      if (page === null || isPagePending(page)) return null;
      const rootIds = selectThumbnailRoots(page);
      if (rootIds.length === 0) return null;

      const blob = await captureThumbnail(core, rootIds, page.color);
      const uploaded = await uploadProjectThumbnail({
        projectId,
        file: await optimizeImageFile({
          file: new File([blob], "preview.png", { type: blob.type }),
          maxSide: IMAGE_MAX_SIDE_PX,
          maxBytes: null,
          acceptedTypes: ASSET_MIME_TYPES,
        }),
      });

      await updateProject({ _id: projectId, previewUrl: uploaded.url });
      return uploaded.url;
    },
    onSuccess: (previewUrl) => {
      if (previewUrl === null) return;
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY],
      });
    },
    onError: (error) => reportError("The thumbnail couldn't be saved", error),
  });
}
