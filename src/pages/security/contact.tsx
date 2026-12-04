import { SecurityContactView } from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";

const SecurityContactPage: NextPageWithLayout = () => <SecurityContactView />;

export default Object.assign(SecurityContactPage, {
  layout: "Default" as const,
});
