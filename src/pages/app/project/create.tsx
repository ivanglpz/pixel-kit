import { Input } from "@/editor/components/input";
import { PROJECT_ID_ATOM } from "@/editor/states/projects";
import { ADD_TAB_ATOM } from "@/editor/states/tabs";
import { NextPageWithLayout } from "@/pages/_app";
import { fetchListOrgs } from "@/services/organizations";
import { createProject } from "@/services/projects";
import { useMutation } from "@tanstack/react-query";
import { useSetAtom } from "jotai";
import { FileQuestion, LayoutDashboard } from "lucide-react";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const ProjectCreate: NextPageWithLayout = () => {
  const [orgId, setOrgId] = useState<string | null>(null);
  const router = useRouter();
  const setSelected = useSetAtom(PROJECT_ID_ATOM);
  const setTabs = useSetAtom(ADD_TAB_ATOM);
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
      setTabs(data);
      setSelected(data._id);
      router.push(`/app/project/${data._id}`);
      toast.success("Project created successfully", {
        description: `The project "${data.name}" was added to your organization.`,
      });
      router.push(`/app/project/${data?._id}`);
    },
    onError: (error) => {
      toast.error("Failed to create project", {
        description:
          error?.message ||
          "There was an error creating your project. Please try again.",
      });
    },
  });

  useEffect(() => {
    mutateOrgs.mutate();
  }, []);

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
              value={orgId ?? ""}
              onChange={(e) => {
                setOrgId(e);
              }}
            ></Input.Select>
          </Input.Container>
        </header>
        <div className="flex flex-row gap-3">
          {Array.from({
            length: 5,
          }).map((e, index) => {
            if (index > 0) {
              return (
                <div
                  key={`static-${index}`}
                  className="p-3 flex flex-col w-25 h-25 justify-end border-gray-150 border text-black dark:text-white dark:border-gray-700 rounded-[8px] opacity-60"
                >
                  <FileQuestion size={20} />

                  <div className="flex flex-row">
                    <p className="font-bold w-auto">?????</p>
                  </div>
                </div>
              );
            }
            return (
              <button
                key={`options-create-${index}`}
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
            );
          })}
        </div>
        {/* <Input.Label text="Name" />
        <Input.Text
          value={formik.values.name}
          onChange={(e) => formik.setFieldValue("name", e)}
        />
        <Button.Primary onClick={() => formik.submitForm()}>
          <Plus size={constants.icon.size} />
          Create
        </Button.Primary> */}
      </div>
    </section>
  );
};

ProjectCreate.layout = "Editor";

export default ProjectCreate;
