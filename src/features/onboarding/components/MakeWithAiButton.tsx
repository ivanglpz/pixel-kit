import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSessionState } from "@/hooks/useSessionState";
import { track } from "@/analytics/client";
import type { McpCtaSource } from "@/analytics/events";
import { mcpCtaHref } from "@/config/routes";
import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface MakeWithAiButtonProps {
  readonly source: McpCtaSource;
  readonly variant: "default" | "outline";
  readonly compact: boolean;
}

export function MakeWithAiButton({
  source,
  variant,
  compact,
}: MakeWithAiButtonProps) {
  const t = useTranslations("onboarding");
  const session = useSessionState();

  const handleClick = () => {
    track("mcp_cta_clicked", { source, signed_in: session === "signed-in" });
  };

  const button = (
    <Button asChild size="sm" variant={variant}>
      <Link
        href={mcpCtaHref(session)}
        aria-label={compact ? t("cta") : undefined}
        onClick={handleClick}
      >
        <Sparkles aria-hidden="true" />
        <span className={compact ? "hidden sm:inline" : undefined}>
          {t("cta")}
        </span>
      </Link>
    </Button>
  );

  if (!compact) return button;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>{t("ctaHint")}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
