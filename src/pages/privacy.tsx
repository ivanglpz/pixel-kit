import {
  CONTACT_EMAIL,
  ContactLink,
  LegalLayout,
  LegalSection,
} from "@/features/marketing";
import type { NextPageWithLayout } from "@/pages/_app";
import { useTranslations } from "next-intl";

const DATA_ITEMS = ["account", "projects", "images", "analytics"] as const;

const PLAIN_SECTIONS = ["use", "sharing"] as const;
const RICH_SECTIONS = ["deletion", "contact"] as const;

function PolicySections() {
  const t = useTranslations("legal.privacy");

  return (
    <>
      <LegalSection title={t("data.title")}>
        <p>{t("data.intro")}</p>
        <ul className="flex list-disc flex-col gap-2 pl-5">
          {DATA_ITEMS.map((item) => (
            <li key={item}>{t(`data.items.${item}`)}</li>
          ))}
        </ul>
      </LegalSection>
      {PLAIN_SECTIONS.map((key) => (
        <LegalSection key={key} title={t(`${key}.title`)}>
          <p>{t(`${key}.body`)}</p>
        </LegalSection>
      ))}
      {RICH_SECTIONS.map((key) => (
        <LegalSection key={key} title={t(`${key}.title`)}>
          <p>
            {t.rich(`${key}.body`, { email: CONTACT_EMAIL, mail: ContactLink })}
          </p>
        </LegalSection>
      ))}
    </>
  );
}

const PrivacyPage: NextPageWithLayout = () => {
  const t = useTranslations("legal.privacy");
  const tSeo = useTranslations("seo.privacy");

  return (
    <LegalLayout
      title={t("title")}
      seoTitle={tSeo("title")}
      seoDescription={tSeo("description")}
      path="/privacy"
      intro={t("intro")}
    >
      <PolicySections />
    </LegalLayout>
  );
};

export default Object.assign(PrivacyPage, { layout: "Default" as const });
