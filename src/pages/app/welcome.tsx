import { WelcomeView } from "@/features/onboarding";
import type { NextPageWithLayout } from "../_app";

const Welcome: NextPageWithLayout = () => <WelcomeView />;

export default Object.assign(Welcome, { layout: "App" as const });
