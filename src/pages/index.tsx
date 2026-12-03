import { HomeView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const HomePage: NextPageWithLayout = () => <HomeView />;

export default Object.assign(HomePage, { layout: "Default" as const });
