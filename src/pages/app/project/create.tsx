import { Input } from "@/editor/ui";
import { useRunOnMount } from "@/hooks/useRunOnMount";
import { useTabs } from "@/hooks/useTabs";
import type { NextPageWithLayout } from "@/pages/_app";
import { fetchListOrgs } from "@/services/organizations";
import { createProject } from "@/services/projects";
import { useMutation } from "@tanstack/react-query";
import { FileQuestion, LayoutDashboard } from "lucide-react";
import { useRouter } from "next/router";
import { useState } from "react";
import { toast } from "sonner";

const PLACEHOLDER_IDS = [
  "placeholder-1",
  "placeholder-2",
  "placeholder-3",
  "placeholder-4",
] as const;

const ProjectCreate: NextPageWithLayout = () => {
  const [orgId, setOrgId] = useState<string | null>(null);
  const router = useRouter();
  const { addTab } = useTabs();
  const mutateOrgs = useMutation({
    mutationKey: ["create_orgs"],
    mutationFn: async () => fetchListOrgs(),
    onSuccess: (data) => {
      setOrgId(data.at(0)?._id ?? null);
    },
  });

  const mutateNewProject = useMutation({
    mutationKey: ["new_project", orgId],
    mutationFn: async (values: { name: string }) => {
      if (!orgId) {
        throw new Error("Org Id is require");
      }
      return createProject({
        name: values.name,
        organization: orgId,
      });
    },
    onSuccess: (data) => {
      addTab(data);
      void router.push(`/app/project/${data._id}`);
      toast.success("Project created successfully", {
        description: `The project "${data.name}" was added to your organization.`,
      });
      void router.push(`/app/project/${data?._id}`);
    },
    onError: (error) => {
      toast.error("Failed to create project", {
        description:
          error?.message ||
          "There was an error creating your project. Please try again.",
      });
    },
  });

  useRunOnMount(() => mutateOrgs.mutate());

  return (
    <section className="flex flex-col items-center h-full justify-center">
      <div className="flex flex-col gap-3">
        <header className="flex flex-row items-center gap-3">
          <p>Create file in:</p>
          <Input.Container>
            <Input.Select
              options={
                mutateOrgs?.data?.map((e) => {
                  return {
                    id: e?._id,
                    label: e?.name,
                    value: e?._id,
                  };
                }) || []
              }
              value={orgId}
              onChange={(e) => {
                setOrgId(e);
              }}
            ></Input.Select>
          </Input.Container>
        </header>
        <div className="flex flex-row gap-3">
          <button
            className="p-3 flex flex-col w-25 h-25 justify-end border-gray-150 border text-black dark:text-white dark:border-gray-700 rounded-[8px] cursor-pointer hover:bg-brand"
            onClick={() => {
              mutateNewProject.mutate({
                name: "Untitled",
              });
            }}
          >
            <LayoutDashboard size={20} />

            <div className="flex flex-row">
              <p className="font-bold w-auto">Design</p>
            </div>
          </button>
          {PLACEHOLDER_IDS.map((placeholderId) => (
            <div
              key={placeholderId}
              className="p-3 flex flex-col w-25 h-25 justify-end border-gray-150 border text-black dark:text-white dark:border-gray-700 rounded-[8px] opacity-60"
            >
              <FileQuestion size={20} />

              <div className="flex flex-row">
                <p className="font-bold w-auto">?????</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

ProjectCreate.layout = "Editor";

export default ProjectCreate;
