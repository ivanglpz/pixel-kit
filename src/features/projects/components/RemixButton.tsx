import { Button } from "@/components/ui/button";
import { useSessionState } from "@/hooks/useSessionState";
import { track } from "@/analytics/client";
import { remixEntryHref } from "@/config/routes";
import type { RemixGoal } from "@/domain/remix";
import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface RemixButtonProps {
  readonly projectId: string;
  readonly name: string;
  readonly source: "public_view" | "showcase";
  readonly goal: RemixGoal;
  readonly variant: "default" | "outline";
  readonly size: "sm" | "lg";
  readonly className?: string;
}

export function RemixButton({
  projectId,
  name,
  source,
  goal,
  variant,
  size,
  className,
}: RemixButtonProps) {
  const t = useTranslations("remix");
  const session = useSessionState();

  const handleClick = () => {
    track("remix_clicked", {
      source,
      signed_in: session === "signed-in",
      goal,
    });
  };

  return (
    <Button asChild size={size} variant={variant} className={className}>
      <Link
        href={remixEntryHref(projectId, session, goal)}
        aria-label={
          goal === "connect"
            ? t("ctaConnectLabel", { name })
            : t("ctaLabel", { name })
        }
        onClick={handleClick}
      >
        <Copy aria-hidden="true" />
        {goal === "connect" ? t("ctaConnect") : t("cta")}
      </Link>
    </Button>
  );
}
