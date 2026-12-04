import { ConnectAiView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const ConnectAiPage: NextPageWithLayout = () => <ConnectAiView />;

export default Object.assign(ConnectAiPage, { layout: "Default" as const });
