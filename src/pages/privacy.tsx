import { ContactLink } from "@/components/legal/ContactLink";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { LegalSection } from "@/components/legal/LegalSection";
import type { NextPageWithLayout } from "@/pages/_app";
import { CONTACT_EMAIL } from "@/utils/legal";
import { useTranslations } from "next-intl";

const DATA_ITEMS = ["account", "projects", "images", "analytics"] as const;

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
      <LegalSection title={t("data.title")}>
        <p>{t("data.intro")}</p>
        <ul className="flex list-disc flex-col gap-2 pl-5">
          {DATA_ITEMS.map((item) => (
            <li key={item}>{t(`data.items.${item}`)}</li>
          ))}
        </ul>
      </LegalSection>
      <LegalSection title={t("use.title")}>
        <p>{t("use.body")}</p>
      </LegalSection>
      <LegalSection title={t("sharing.title")}>
        <p>{t("sharing.body")}</p>
      </LegalSection>
      <LegalSection title={t("deletion.title")}>
        <p>
          {t.rich("deletion.body", {
            email: CONTACT_EMAIL,
            mail: ContactLink,
          })}
        </p>
      </LegalSection>
      <LegalSection title={t("contact.title")}>
        <p>
          {t.rich("contact.body", { email: CONTACT_EMAIL, mail: ContactLink })}
        </p>
      </LegalSection>
    </LegalLayout>
  );
};
PrivacyPage.layout = "Default";

export default PrivacyPage;
