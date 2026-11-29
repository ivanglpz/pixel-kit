import {
  ASSET_FACETS_QUERY_KEY,
  ASSETS_QUERY_KEY,
  AssetUploadError,
  uploadAsset,
} from "@/services/assets";
import { ASSET_UPLOAD_ERROR_MESSAGES } from "@/utils/assets";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useUploadPhoto(projectId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (photo: File) => {
      if (projectId === null) {
        throw new Error("A project is required to upload a photo");
      }
      return uploadAsset({ projectId, file: photo, onProgress: null });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [ASSETS_QUERY_KEY] });
      void queryClient.invalidateQueries({
        queryKey: [ASSET_FACETS_QUERY_KEY],
      });
    },
    onError: (error) => {
      toast.error(
        error instanceof AssetUploadError
          ? ASSET_UPLOAD_ERROR_MESSAGES[error.reason]
          : error.message,
      );
    },
  });
}
