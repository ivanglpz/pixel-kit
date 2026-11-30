import { useTranslations } from "next-intl";
import { PrivatePageHead } from "@/components/seo";
import { PixelGuestEditorApp } from "@/editor";
import type { NextPageWithLayout } from "@/pages/_app";

export const GuestPage: NextPageWithLayout = () => {
  const t = useTranslations("seo.editor");
  return (
    <>
      <PrivatePageHead title={t("fallbackTitle")} />
      <PixelGuestEditorApp />
    </>
  );
};
GuestPage.layout = "Default";
export default GuestPage;
