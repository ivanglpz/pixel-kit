import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { PublicProjectIndex } from "@/domain/public-project";
import { useIsOrganizationMember } from "@/features/organizations";
import { RemixButton } from "@/features/projects";
import { createDocumentState } from "../core/document";
import { CURRENT_SCHEMA_VERSION } from "../core/migrations";
import {
  usePrefetchPublicPages,
  usePublicPage,
} from "@/editor/hooks/project/usePublicPage";
import { PublicHeader } from "./PublicHeader";
import { PublicPageStage } from "./PublicPageStage";
import { PublicPageSwitcher } from "./PublicPageSwitcher";

const EMPTY_PUBLIC_DOCUMENT = createDocumentState({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  pages: [],
  currentPageId: null,
});

type PublicPageStatus = "empty" | "ready" | "error" | "loading";

interface PublicPageState {
  readonly pageId: string | null;
  readonly hasData: boolean;
  readonly isError: boolean;
}

function resolvePublicPageStatus({
  pageId,
  hasData,
  isError,
}: PublicPageState): PublicPageStatus {
  if (pageId === null) return "empty";
  if (hasData) return "ready";
  if (isError) return "error";
  return "loading";
}

interface PublicCanvasProps {
  readonly projectId: string;
  readonly index: PublicProjectIndex;
}

export function PublicCanvas({ projectId, index }: PublicCanvasProps) {
  const t = useTranslations("editor.load");
  const [pageId, setPageId] = useState(index.initialPageId);
  const page = usePublicPage(projectId, pageId, index.rev);
  const isMember = useIsOrganizationMember(index.organizationId);

  const status = resolvePublicPageStatus({
    pageId,
    hasData: page.data !== undefined,
    isError: page.isError,
  });

  usePrefetchPublicPages(projectId, index.pages, index.rev, page.isSuccess);

  return (
    <>
      <PublicHeader projectId={projectId} summary={index} isLoading={false}>
        <PublicPageSwitcher
          pages={index.pages}
          currentPageId={pageId}
          onSelect={setPageId}
        />
      </PublicHeader>
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {status === "empty" && <PublicPageStage doc={EMPTY_PUBLIC_DOCUMENT} />}
        {status === "ready" && page.data !== undefined && (
          <PublicPageStage key={`${pageId}:${index.rev}`} doc={page.data} />
        )}
        {status === "error" && (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <p className="text-sm">{t("error")}</p>
            <Button variant="outline" size="sm" onClick={() => page.refetch()}>
              {t("retry")}
            </Button>
          </div>
        )}
        {status === "loading" && (
          <div
            role="status"
            aria-label={t("loading")}
            className="flex h-full items-center justify-center"
          >
            <Loader2 className="size-5 animate-spin text-brand motion-reduce:animate-none" />
          </div>
        )}
        {!isMember && (
          <div className="pointer-events-none absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 flex sm:justify-center">
            <RemixButton
              projectId={projectId}
              name={index.name}
              source="public_view"
              variant="default"
              size="lg"
              className="pointer-events-auto shadow-lg"
            />
          </div>
        )}
      </main>
    </>
  );
}
