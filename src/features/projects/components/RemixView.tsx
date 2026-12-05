import { Button } from "@/components/ui/button";
import { buildHomeHref } from "@/config/routes";
import { projectSharePath } from "@/config/seo";
import type { Route } from "next";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { RemixGoal } from "@/domain/remix";
import { useRemixProject, type RemixStatus } from "../hooks/useRemixProject";

function RemixMessage({
  status,
  projectId,
}: {
  readonly status: Exclude<RemixStatus, { kind: "copying" }>;
  readonly projectId: string | null;
}) {
  const t = useTranslations("remix");
  const message = {
    "no-organization": t("noOrganization"),
    "not-found": t("notFound"),
    failed: t("failed"),
  }[status.kind];

  return (
    <div className="flex max-w-sm flex-col items-center gap-4 text-center">
      <p role="alert" className="text-sm text-text">
        {message}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {status.kind === "failed" && (
          <Button size="sm" onClick={status.retry}>
            {t("retry")}
          </Button>
        )}
        {projectId !== null && status.kind !== "not-found" && (
          <Button asChild size="sm" variant="outline">
            <Link href={projectSharePath({ kind: "id", projectId }) as Route}>
              {t("back")}
            </Link>
          </Button>
        )}
        <Button asChild size="sm" variant="outline">
          <Link href={buildHomeHref()}>{t("goHome")}</Link>
        </Button>
      </div>
    </div>
  );
}

export function RemixView({ goal }: { readonly goal: RemixGoal }) {
  const t = useTranslations("remix");
  const { projectId, status } = useRemixProject(goal);

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center bg-bg p-6">
      {status.kind === "copying" ? (
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-subtle"
        >
          <Loader2
            aria-hidden="true"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          {t("copying")}
        </p>
      ) : (
        <RemixMessage status={status} projectId={projectId} />
      )}
    </div>
  );
}
