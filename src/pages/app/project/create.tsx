import { useRouteRedirect } from "@/hooks/useRouteRedirect";
import type { NextPageWithLayout } from "@/pages/_app";
import { buildHomeHref } from "@/config/routes";

const ProjectCreate: NextPageWithLayout = () => {
  useRouteRedirect(buildHomeHref());
  return null;
};

export default Object.assign(ProjectCreate, { layout: "App" as const });
