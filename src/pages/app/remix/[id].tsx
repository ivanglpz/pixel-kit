import { RemixView } from "@/features/projects";
import type { NextPageWithLayout } from "@/pages/_app";

const RemixPage: NextPageWithLayout = () => <RemixView goal="edit" />;

export default Object.assign(RemixPage, { layout: "App" as const });
