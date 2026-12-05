import { McpLandingView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const McpLandingPage: NextPageWithLayout = () => <McpLandingView />;

export default Object.assign(McpLandingPage, { layout: "Default" as const });
