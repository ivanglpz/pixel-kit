import { PrivacyView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const PrivacyPage: NextPageWithLayout = () => <PrivacyView />;

export default Object.assign(PrivacyPage, { layout: "Default" as const });
