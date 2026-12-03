import { PixelGuestImportApp } from "@/editor";
import type { NextPageWithLayout } from "@/pages/_app";

export const GuestImportPage: NextPageWithLayout = () => {
  return <PixelGuestImportApp />;
};
export default Object.assign(GuestImportPage, { layout: "App" as const });
