import { useTranslations } from "next-intl";
import { PrivatePageHead } from "@/components/seo";
import type { EmbedProps } from "@/domain/embed";
import { PixelKitEmbedApp } from "@/editor";

interface EmbedProjectPageProps {
  readonly link: EmbedProps;
}

export function EmbedProjectPage({ link }: EmbedProjectPageProps) {
  const t = useTranslations("seo.editor");

  return (
    <>
      <PrivatePageHead title={t("fallbackTitle")} />
      <div className="h-dvh w-full overflow-hidden">
        <PixelKitEmbedApp link={link} />
      </div>
    </>
  );
}
