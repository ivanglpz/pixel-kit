import { SECURITY_CONTACT_PATH, SECURITY_PATH } from "@/config/trust";
import { LegalLayout } from "@/features/marketing/components/legal/LegalLayout";
import { LegalSection } from "@/features/marketing/components/legal/LegalSection";
import { useTranslations } from "next-intl";
import { BulletList } from "./BulletList";
import { TrustLink } from "./TrustLink";
import { TrustRelated } from "./TrustRelated";

const SEES_ITEMS = ["designs", "organizations", "assets"] as const;

const DESTRUCTIVE_ITEMS = ["project", "page", "variable", "layers"] as const;

const TIPS = ["review", "scope", "copies", "revoke"] as const;

const PLAIN_SECTIONS = ["uses", "auth", "revoke"] as const;

function SeesSection() {
  const t = useTranslations("trust.security");

  return (
    <LegalSection title={t("sees.title")}>
      <p>{t("sees.body")}</p>
      <BulletList
        ordered={false}
        items={SEES_ITEMS.map((item) => t(`sees.items.${item}`))}
      />
      <p>{t("sees.not")}</p>
    </LegalSection>
  );
}

function DestructiveSection() {
  const t = useTranslations("trust.security");

  return (
    <LegalSection title={t("destructive.title")}>
      <p>{t("destructive.body")}</p>
      <BulletList
        ordered={false}
        items={DESTRUCTIVE_ITEMS.map((item) => t(`destructive.items.${item}`))}
      />
    </LegalSection>
  );
}

function LimitsSection() {
  const t = useTranslations("trust.security");

  return (
    <LegalSection title={t("limits.title")}>
      <p>{t("limits.body")}</p>
      <p className="font-medium text-foreground">{t("limits.tips.title")}</p>
      <BulletList
        ordered={false}
        items={TIPS.map((tip) => t(`limits.tips.${tip}`))}
      />
    </LegalSection>
  );
}

function ReportSection() {
  const t = useTranslations("trust.security");

  return (
    <LegalSection title={t("report.title")}>
      <p>{t("report.body")}</p>
      <p>
        <TrustLink href={SECURITY_CONTACT_PATH} label={t("report.link")} />
      </p>
    </LegalSection>
  );
}

export function SecurityView() {
  const t = useTranslations("trust.security");
  const tSeo = useTranslations("seo.security");

  return (
    <LegalLayout
      title={t("title")}
      seoTitle={tSeo("title")}
      seoDescription={tSeo("description")}
      path={SECURITY_PATH}
      intro={t("intro")}
      isDraft={false}
    >
      <SeesSection />
      {PLAIN_SECTIONS.map((key) => (
        <LegalSection key={key} title={t(`${key}.title`)}>
          <p>{t(`${key}.body`)}</p>
        </LegalSection>
      ))}
      <DestructiveSection />
      <LimitsSection />
      <ReportSection />
      <TrustRelated />
    </LegalLayout>
  );
}
