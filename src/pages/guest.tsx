import { useTranslations } from "next-intl";
import type { GetServerSideProps } from "next";
import { PrivatePageHead } from "@/components/seo";
import { PixelGuestEditorApp } from "@/editor";
import type { NextPageWithLayout } from "@/pages/_app";
import { readServiceEnv } from "@/config/services";
import { enabledOAuthProviders, type OAuthProvider } from "@/domain/oauth";

interface GuestPageProps {
  readonly oauthProviders: OAuthProvider[];
}

export const getServerSideProps: GetServerSideProps<
  GuestPageProps
> = async () => ({
  props: { oauthProviders: enabledOAuthProviders(readServiceEnv()) },
});

export const GuestPage: NextPageWithLayout<GuestPageProps> = ({
  oauthProviders,
}) => {
  const t = useTranslations("seo.editor");
  return (
    <>
      <PrivatePageHead title={t("fallbackTitle")} />
      <PixelGuestEditorApp oauthProviders={oauthProviders} />
    </>
  );
};
export default Object.assign(GuestPage, { layout: "Default" as const });
