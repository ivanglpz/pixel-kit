import {
  ASSET_FACETS_QUERY_KEY,
  ASSET_USAGE_QUERY_KEY,
  ASSETS_QUERY_KEY,
  deleteAssets,
} from "@/services/assets";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useDeletePhotos(projectId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (photoIds: readonly string[]) => {
      if (projectId === null) {
        throw new Error("A project is required to delete photos");
      }
      return deleteAssets(photoIds);
    },
    onSuccess: (results) => {
      void queryClient.invalidateQueries({ queryKey: [ASSETS_QUERY_KEY] });
      void queryClient.invalidateQueries({
        queryKey: [ASSET_FACETS_QUERY_KEY],
      });
      void queryClient.invalidateQueries({
        queryKey: [ASSET_USAGE_QUERY_KEY],
      });
      const failedCount = results.filter(
        (result) => result.kind !== "deleted",
      ).length;
      if (failedCount === 0) {
        toast.success("Images deleted successfully");
        return;
      }
      toast.error(
        `${failedCount} of ${results.length} images couldn't be deleted`,
        {
          description:
            "You may not have permission to delete them, or they were already removed.",
        },
      );
    },
    onError: (error) => {
      toast.error("Failed to delete images", {
        description:
          error.message ||
          "There was an error deleting your images. Please try again.",
      });
    },
  });
}
