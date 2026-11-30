import { HomeView } from "@/features/dashboard";
import type { NextPageWithLayout } from "../_app";

const App: NextPageWithLayout = () => <HomeView />;

App.layout = "App";
export default App;
