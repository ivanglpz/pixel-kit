import { HomeView } from "@/features/dashboard";
import type { NextPageWithLayout } from "../_app";

const App: NextPageWithLayout = () => <HomeView />;

export default Object.assign(App, { layout: "App" as const });
