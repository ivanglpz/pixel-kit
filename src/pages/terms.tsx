import { TermsView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const TermsPage: NextPageWithLayout = () => <TermsView />;

export default Object.assign(TermsPage, { layout: "Default" as const });
