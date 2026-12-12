import { MCP_GUIDE_PATH } from "@/domain/access-tokens";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

export function McpNextStep() {
  const t = useTranslations("settings.connect");

  return (
    <p
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-subtle"
    >
      {t("nextStep")}
      <Link
        href={MCP_GUIDE_PATH}
        className="inline-flex items-center gap-1 rounded-sm text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        {t("nextStepLink")}
        <ArrowRight aria-hidden="true" className="size-3" />
      </Link>
    </p>
  );
}
