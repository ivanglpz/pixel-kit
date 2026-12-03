import { HomeView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const HomePage: NextPageWithLayout = () => <HomeView />;
HomePage.layout = "Default";

export default HomePage;
