import { CreateProjectDialog } from "@/components/dashboard/CreateProjectDialog";
import type { NextPageWithLayout } from "@/pages/_app";
import { useRouter } from "next/router";

const ProjectCreate: NextPageWithLayout = () => {
  const router = useRouter();

  const handleOpenChange = (open: boolean) => {
    if (!open) void router.push("/app");
  };

  return (
    <CreateProjectDialog
      open
      defaultOrganizationId={null}
      onOpenChange={handleOpenChange}
    />
  );
};

ProjectCreate.layout = "Editor";

export default ProjectCreate;
