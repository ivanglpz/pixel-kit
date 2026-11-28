import { updateProject, type UpdateProjectPayload } from "@/services/projects";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PROJECT_QUERY_KEY, type ProjectDetail } from "./useProject";

export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProjectPayload) => updateProject(payload),
    onSuccess: (_updated, payload) => {
      queryClient.setQueryData<ProjectDetail>(
        [PROJECT_QUERY_KEY, payload._id],
        (previous) =>
          previous === undefined
            ? previous
            : {
                ...previous,
                summary: {
                  ...previous.summary,
                  name: payload.name,
                  isPublic: payload.isPublic,
                },
              },
      );
    },
    onError: () => toast.error("The project couldn't be updated"),
  });
}
