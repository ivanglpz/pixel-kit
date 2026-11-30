import { ContactLink } from "@/components/legal/ContactLink";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { LegalSection } from "@/components/legal/LegalSection";
import type { NextPageWithLayout } from "@/pages/_app";
import { CONTACT_EMAIL } from "@/utils/legal";
import { useTranslations } from "next-intl";

const SECTIONS = [
  "use",
  "content",
  "service",
  "termination",
  "changes",
] as const;

const TermsPage: NextPageWithLayout = () => {
  const t = useTranslations("legal.terms");
  const tSeo = useTranslations("seo.terms");

  return (
    <LegalLayout
      title={t("title")}
      seoTitle={tSeo("title")}
      seoDescription={tSeo("description")}
      path="/terms"
      intro={t("intro")}
    >
      {SECTIONS.map((section) => (
        <LegalSection key={section} title={t(`${section}.title`)}>
          <p>{t(`${section}.body`)}</p>
        </LegalSection>
      ))}
      <LegalSection title={t("contact.title")}>
        <p>
          {t.rich("contact.body", { email: CONTACT_EMAIL, mail: ContactLink })}
        </p>
      </LegalSection>
    </LegalLayout>
  );
};
TermsPage.layout = "Default";

export default TermsPage;
