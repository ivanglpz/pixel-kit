import { WelcomeView } from "@/features/onboarding";
import type { NextPageWithLayout } from "../_app";

const Welcome: NextPageWithLayout = () => <WelcomeView />;

Welcome.layout = "App";
export default Welcome;
