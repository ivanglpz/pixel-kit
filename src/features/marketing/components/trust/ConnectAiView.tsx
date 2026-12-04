import { MCP_GUIDE_PATH, MCP_PATH } from "@/domain/access-tokens";
import { SITE_URL } from "@/config/seo";
import { SECURITY_PATH } from "@/config/trust";
import { CopyField } from "@/features/account";
import { LegalLayout } from "@/features/marketing/components/legal/LegalLayout";
import { LegalSection } from "@/features/marketing/components/legal/LegalSection";
import { useTranslations } from "next-intl";
import { BulletList } from "./BulletList";
import { TrustLink } from "./TrustLink";
import { TrustRelated } from "./TrustRelated";

const MCP_URL = `${SITE_URL}${MCP_PATH}`;

const STEPS = ["open", "add", "approve", "use"] as const;

const EXAMPLES = ["list", "landing", "review"] as const;

function UrlSection() {
  const t = useTranslations("trust.connect");
  const tUrl = useTranslations("docs.mcp.url");

  return (
    <LegalSection title={t("url.title")}>
      <p>{t("url.body")}</p>
      <CopyField
        id="connector-url"
        label={tUrl("label")}
        value={MCP_URL}
        copyLabel={tUrl("copy")}
        copiedMessage={tUrl("copied")}
        display="code"
        autoFocus={false}
        onCopy={null}
      />
    </LegalSection>
  );
}

function ClaudeSection() {
  const t = useTranslations("trust.connect.claude");

  return (
    <LegalSection title={t("title")}>
      <BulletList ordered items={STEPS.map((step) => t(`steps.${step}`))} />
    </LegalSection>
  );
}

function ChatgptSection() {
  const t = useTranslations("trust.connect.chatgpt");

  return (
    <LegalSection title={t("title")}>
      <BulletList ordered items={STEPS.map((step) => t(`steps.${step}`))} />
    </LegalSection>
  );
}

function CodingSection() {
  const t = useTranslations("trust.connect.coding");

  return (
    <LegalSection title={t("title")}>
      <p>{t("body")}</p>
      <p>
        <TrustLink href={MCP_GUIDE_PATH} label={t("link")} />
      </p>
    </LegalSection>
  );
}

function ExamplesSection() {
  const t = useTranslations("trust.connect.examples");

  return (
    <LegalSection title={t("title")}>
      <BulletList
        ordered={false}
        items={EXAMPLES.map((example) => t(`items.${example}`))}
      />
    </LegalSection>
  );
}

function DisconnectSection() {
  const t = useTranslations("trust.connect.disconnect");

  return (
    <LegalSection title={t("title")}>
      <p>{t("body")}</p>
      <p>
        <TrustLink href={SECURITY_PATH} label={t("link")} />
      </p>
    </LegalSection>
  );
}

export function ConnectAiView() {
  const t = useTranslations("trust.connect");
  const tSeo = useTranslations("seo.connect");

  return (
    <LegalLayout
      title={t("title")}
      seoTitle={tSeo("title")}
      seoDescription={tSeo("description")}
      path="/connect-ai"
      intro={t("intro")}
      isDraft={false}
    >
      <LegalSection title={t("before.title")}>
        <p>{t("before.body")}</p>
      </LegalSection>
      <UrlSection />
      <ClaudeSection />
      <ChatgptSection />
      <CodingSection />
      <ExamplesSection />
      <DisconnectSection />
      <TrustRelated />
    </LegalLayout>
  );
}
