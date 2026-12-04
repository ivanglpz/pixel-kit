import {
  CONNECT_AI_PATH,
  SECURITY_CONTACT_PATH,
  SECURITY_PATH,
} from "@/config/trust";
import { useTranslations } from "next-intl";
import { TrustLink } from "./TrustLink";

export function TrustRelated() {
  const t = useTranslations("trust.nav");

  return (
    <nav
      aria-label={t("related")}
      className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-sm"
    >
      <TrustLink href={SECURITY_PATH} label={t("security")} />
      <TrustLink href={CONNECT_AI_PATH} label={t("connect")} />
      <TrustLink href={SECURITY_CONTACT_PATH} label={t("contact")} />
      <TrustLink href="/privacy" label={t("privacy")} />
      <TrustLink href="/terms" label={t("terms")} />
    </nav>
  );
}
