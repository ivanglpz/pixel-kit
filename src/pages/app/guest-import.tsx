import { PixelGuestImportApp } from "@/editor";
import type { NextPageWithLayout } from "@/pages/_app";

export const GuestImportPage: NextPageWithLayout = () => {
  return <PixelGuestImportApp />;
};
GuestImportPage.layout = "App";
export default GuestImportPage;
