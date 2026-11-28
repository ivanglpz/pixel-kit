import { deleteManyPhotos } from "@/services/photos";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PROJECT_PHOTOS_QUERY_KEY } from "./usePhotos";

export function useDeletePhotos(projectId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (photoIds: readonly string[]) => {
      if (projectId === null) {
        throw new Error("A project is required to delete photos");
      }
      await deleteManyPhotos({ photoIds: [...photoIds], projectId });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [PROJECT_PHOTOS_QUERY_KEY, projectId],
      });
      toast.success("Images deleted successfully");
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
