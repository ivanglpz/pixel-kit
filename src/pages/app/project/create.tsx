import { useRouteRedirect } from "@/hooks/useRouteRedirect";
import type { NextPageWithLayout } from "@/pages/_app";
import { buildHomeHref } from "@/config/routes";

const ProjectCreate: NextPageWithLayout = () => {
  useRouteRedirect(buildHomeHref());
  return null;
};

ProjectCreate.layout = "App";

export default ProjectCreate;
