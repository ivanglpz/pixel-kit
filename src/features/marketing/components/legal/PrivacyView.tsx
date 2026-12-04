import { PRIVACY_PATH } from "@/config/trust";
import { useTranslations } from "next-intl";
import { BulletList } from "../trust/BulletList";
import { CONTACT_EMAIL, LEGAL_OPERATOR } from "../../utils/legal";
import { ContactLink } from "./ContactLink";
import { LegalLayout } from "./LegalLayout";
import { LegalSection } from "./LegalSection";

const DATA_ITEMS = [
  "account",
  "projects",
  "images",
  "session",
  "analytics",
  "connector",
] as const;

const SHARING_ITEMS = ["hosting", "images", "analytics", "signin"] as const;

const PLAIN_SECTIONS = [
  "ai",
  "retention",
  "rights",
  "children",
  "transfers",
] as const;

const RICH_SECTIONS = ["deletion", "contact"] as const;

function OperatorSection() {
  const t = useTranslations("legal.privacy");
  const tLegal = useTranslations("legal");

  return (
    <LegalSection title={t("operator.title")}>
      <p>
        {t.rich("operator.body", {
          operator: LEGAL_OPERATOR ?? tLegal("pending"),
          email: CONTACT_EMAIL,
          mail: ContactLink,
        })}
      </p>
    </LegalSection>
  );
}

function DataSections() {
  const t = useTranslations("legal.privacy");

  return (
    <>
      <LegalSection title={t("data.title")}>
        <p>{t("data.intro")}</p>
        <BulletList
          ordered={false}
          items={DATA_ITEMS.map((item) => t(`data.items.${item}`))}
        />
      </LegalSection>
      <LegalSection title={t("use.title")}>
        <p>{t("use.body")}</p>
      </LegalSection>
      <LegalSection title={t("sharing.title")}>
        <p>{t("sharing.intro")}</p>
        <BulletList
          ordered={false}
          items={SHARING_ITEMS.map((item) => t(`sharing.items.${item}`))}
        />
      </LegalSection>
    </>
  );
}

function ClosingSections() {
  const t = useTranslations("legal.privacy");

  return (
    <>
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

export function PrivacyView() {
  const t = useTranslations("legal.privacy");
  const tSeo = useTranslations("seo.privacy");

  return (
    <LegalLayout
      title={t("title")}
      seoTitle={tSeo("title")}
      seoDescription={tSeo("description")}
      path={PRIVACY_PATH}
      intro={t("intro")}
      isDraft
    >
      <OperatorSection />
      <DataSections />
      <ClosingSections />
    </LegalLayout>
  );
}
