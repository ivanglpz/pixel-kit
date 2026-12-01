import { Button } from "@/components/ui/button";
import { buildHomeHref } from "@/config/routes";
import { MCP_GUIDE_PATH, type ConnectStatus } from "@/domain/access-tokens";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface ConnectStatusNoteProps {
  readonly status: Exclude<ConnectStatus, { kind: "idle" }>;
}

const TROUBLESHOOTING_HREF = `${MCP_GUIDE_PATH}#troubleshooting` as const;

export function ConnectStatusNote({ status }: ConnectStatusNoteProps) {
  const t = useTranslations("onboarding.connect");

  return (
    <div role="status" className="flex min-h-14 items-center gap-3">
      {status.kind === "waiting" && (
        <>
          <Loader2
            aria-hidden="true"
            className="size-4 shrink-0 animate-spin text-subtle motion-reduce:animate-none"
          />
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-medium">{t("waiting")}</p>
            <p className="text-2xs text-subtle">{t("waitingHint")}</p>
          </div>
        </>
      )}
      {status.kind === "connected" && (
        <>
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft">
            <Check aria-hidden="true" className="size-3.5 text-brand" />
          </span>
          <p className="text-xs font-medium">{t("connected")}</p>
          <Button asChild size="sm" className="ml-auto">
            <Link href={buildHomeHref()}>{t("seeProjects")}</Link>
          </Button>
        </>
      )}
      {status.kind === "timed-out" && (
        <Link
          href={TROUBLESHOOTING_HREF}
          className="inline-flex items-center gap-1 rounded-sm text-xs text-subtle underline-offset-4 outline-none hover:text-text hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          {t("timedOut")}
          <ExternalLink aria-hidden="true" className="size-3" />
        </Link>
      )}
    </div>
  );
}
