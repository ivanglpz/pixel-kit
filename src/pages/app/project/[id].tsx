import { AuthProjects } from "@/features/dashboard";
import { PixelEditorApp } from "@/editor";
import type { NextPageWithLayout } from "@/pages/_app";

export const ProjectById: NextPageWithLayout = () => {
  return (
    <AuthProjects>
      <PixelEditorApp />
    </AuthProjects>
  );
};
export default Object.assign(ProjectById, { layout: "Editor" as const });
