import { SecurityView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const SecurityPage: NextPageWithLayout = () => <SecurityView />;

export default Object.assign(SecurityPage, { layout: "Default" as const });
