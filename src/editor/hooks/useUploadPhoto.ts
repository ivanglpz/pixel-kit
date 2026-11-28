import { uploadPhoto } from "@/services/photo";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PROJECT_PHOTOS_QUERY_KEY } from "./usePhotos";

export function useUploadPhoto(projectId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (photo: File) => {
      if (projectId === null) {
        throw new Error("A project is required to upload a photo");
      }
      const formData = new FormData();
      formData.append("image", photo);
      formData.append("projectId", projectId);
      return uploadPhoto(formData);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [PROJECT_PHOTOS_QUERY_KEY, projectId],
      });
    },
    onError: (error: { response?: { data?: { error?: string } } }) => {
      toast.error(
        error.response?.data?.error ?? "The image couldn't be uploaded",
      );
    },
  });
}
