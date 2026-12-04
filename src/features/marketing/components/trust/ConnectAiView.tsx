import { MCP_GUIDE_PATH, mcpServerUrl } from "@/domain/access-tokens";
import { SITE_URL } from "@/config/seo";
import { CONNECT_AI_PATH, SECURITY_PATH } from "@/config/trust";
import { CopyField } from "@/features/account";
import { LegalLayout } from "@/features/marketing/components/legal/LegalLayout";
import { LegalSection } from "@/features/marketing/components/legal/LegalSection";
import { useTranslations } from "next-intl";
import { BulletList } from "./BulletList";
import { TrustLink } from "./TrustLink";
import { TrustRelated } from "./TrustRelated";

const MCP_URL = mcpServerUrl(SITE_URL);

const STEPS = ["open", "add", "approve", "use"] as const;

const EXAMPLES = ["landing", "review"] as const;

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

function AssistantSection({
  assistant,
}: Readonly<{ assistant: "claude" | "chatgpt" }>) {
  const t = useTranslations("trust.connect");
  const tAssistant = useTranslations(`trust.connect.${assistant}`);

  return (
    <LegalSection title={tAssistant("title")}>
      <BulletList
        ordered
        items={STEPS.map((step) =>
          step === "approve" ? t("approve") : tAssistant(`steps.${step}`),
        )}
      />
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
  const tPrompts = useTranslations("docs.mcp.check.prompts");

  return (
    <LegalSection title={t("title")}>
      <BulletList
        ordered={false}
        items={[
          tPrompts("list"),
          ...EXAMPLES.map((example) => t(`items.${example}`)),
        ]}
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
      path={CONNECT_AI_PATH}
      intro={t("intro")}
      isDraft={false}
    >
      <LegalSection title={t("before.title")}>
        <p>{t("before.body")}</p>
      </LegalSection>
      <UrlSection />
      <AssistantSection assistant="claude" />
      <AssistantSection assistant="chatgpt" />
      <CodingSection />
      <ExamplesSection />
      <DisconnectSection />
      <TrustRelated />
    </LegalLayout>
  );
}
