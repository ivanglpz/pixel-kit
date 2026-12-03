import { ConnectAiView } from "@/features/onboarding";
import type { NextPageWithLayout } from "../_app";

const Connect: NextPageWithLayout = () => <ConnectAiView />;

export default Object.assign(Connect, { layout: "App" as const });
