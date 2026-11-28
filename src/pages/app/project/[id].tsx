import { AuthProjects } from "@/components/AuthProjects";
import { PixelEditorApp } from "@/editor";
import type { NextPageWithLayout } from "@/pages/_app";

export const ProjectById: NextPageWithLayout = () => {
  return (
    <AuthProjects>
      <PixelEditorApp />
    </AuthProjects>
  );
};
ProjectById.layout = "Editor";
export default ProjectById;
