import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useSessionState } from "@/hooks/useSessionState";
import { track } from "@/analytics/client";
import type { McpCtaSource } from "@/analytics/events";
import { mcpCtaHref } from "@/config/routes";
import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface MakeWithAiMenuItemProps {
  readonly source: McpCtaSource;
}

export function MakeWithAiMenuItem({ source }: MakeWithAiMenuItemProps) {
  const t = useTranslations("onboarding");
  const session = useSessionState();

  const handleClick = () => {
    track("mcp_cta_clicked", { source, signed_in: session === "signed-in" });
  };

  return (
    <DropdownMenuItem asChild>
      <Link href={mcpCtaHref(session)} onClick={handleClick}>
        <Sparkles aria-hidden="true" />
        {t("cta")}
      </Link>
    </DropdownMenuItem>
  );
}
