import { Button } from "@/components/ui/button";
import { useSessionState } from "@/hooks/useSessionState";
import { track } from "@/analytics/client";
import { remixEntryHref } from "@/config/routes";
import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface RemixButtonProps {
  readonly projectId: string;
  readonly name: string;
  readonly source: "public_view" | "showcase";
  readonly variant: "default" | "outline";
  readonly size: "sm" | "lg";
  readonly className?: string;
}

export function RemixButton({
  projectId,
  name,
  source,
  variant,
  size,
  className,
}: RemixButtonProps) {
  const t = useTranslations("remix");
  const session = useSessionState();

  const handleClick = () => {
    track("remix_clicked", { source, signed_in: session === "signed-in" });
  };

  return (
    <Button asChild size={size} variant={variant} className={className}>
      <Link
        href={remixEntryHref(projectId, session)}
        aria-label={t("ctaLabel", { name })}
        onClick={handleClick}
      >
        <Copy aria-hidden="true" />
        {t("cta")}
      </Link>
    </Button>
  );
}
