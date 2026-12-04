import { SECURITY_CONTACT_PATH, SECURITY_TXT_PATH } from "@/config/trust";
import { ContactLink } from "@/features/marketing/components/legal/ContactLink";
import { LegalLayout } from "@/features/marketing/components/legal/LegalLayout";
import { LegalSection } from "@/features/marketing/components/legal/LegalSection";
import { CONTACT_EMAIL } from "@/features/marketing/utils/legal";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TrustRelated } from "./TrustRelated";

const PLAIN_SECTIONS = ["scope", "rules", "response"] as const;

function securityTxtLink(chunks: ReactNode) {
  return (
    <a
      href={SECURITY_TXT_PATH}
      className="font-medium text-foreground underline underline-offset-4 outline-none hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {chunks}
    </a>
  );
}

export function SecurityContactView() {
  const t = useTranslations("trust.contact");
  const tSeo = useTranslations("seo.securityContact");

  return (
    <LegalLayout
      title={t("title")}
      seoTitle={tSeo("title")}
      seoDescription={tSeo("description")}
      path={SECURITY_CONTACT_PATH}
      intro={t("intro")}
      isDraft={false}
    >
      <LegalSection title={t("how.title")}>
        <p>{t.rich("how.body", { email: CONTACT_EMAIL, mail: ContactLink })}</p>
      </LegalSection>
      {PLAIN_SECTIONS.map((key) => (
        <LegalSection key={key} title={t(`${key}.title`)}>
          <p>{t(`${key}.body`)}</p>
        </LegalSection>
      ))}
      <LegalSection title={t("file.title")}>
        <p>
          {t.rich("file.body", {
            path: SECURITY_TXT_PATH,
            link: securityTxtLink,
          })}
        </p>
      </LegalSection>
      <TrustRelated />
    </LegalLayout>
  );
}
