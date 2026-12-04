import { TERMS_PATH } from "@/config/trust";
import { useTranslations } from "next-intl";
import { CONTACT_EMAIL, LEGAL_OPERATOR } from "../../utils/legal";
import { ContactLink } from "./ContactLink";
import { LegalLayout } from "./LegalLayout";
import { LegalSection } from "./LegalSection";

const SECTIONS = [
  "use",
  "content",
  "connector",
  "service",
  "thirdParties",
  "termination",
  "changes",
] as const;

function TermsSections() {
  const t = useTranslations("legal.terms");
  const tLegal = useTranslations("legal");

  return (
    <>
      <LegalSection title={t("operator.title")}>
        <p>
          {t("operator.body", {
            operator: LEGAL_OPERATOR ?? tLegal("pending"),
          })}
        </p>
      </LegalSection>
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
    </>
  );
}

export function TermsView() {
  const t = useTranslations("legal.terms");
  const tSeo = useTranslations("seo.terms");

  return (
    <LegalLayout
      title={t("title")}
      seoTitle={tSeo("title")}
      seoDescription={tSeo("description")}
      path={TERMS_PATH}
      intro={t("intro")}
      isDraft
    >
      <TermsSections />
    </LegalLayout>
  );
}
