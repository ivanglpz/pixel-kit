import { RemixView } from "@/features/projects";
import type { NextPageWithLayout } from "@/pages/_app";

const RemixConnectPage: NextPageWithLayout = () => <RemixView goal="connect" />;

export default Object.assign(RemixConnectPage, { layout: "App" as const });
