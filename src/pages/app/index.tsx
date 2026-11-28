import { ProjectsView } from "@/components/dashboard/ProjectsView";
import type { NextPageWithLayout } from "../_app";

const App: NextPageWithLayout = () => <ProjectsView />;

App.layout = "App";
export default App;
