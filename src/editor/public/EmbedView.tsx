import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { EmbedProps } from "@/domain/embed";
import { useEmbedPage } from "@/editor/hooks/project/useEmbedPage";
import { useStopZoom } from "../hooks/useStopZoom";
import { PublicPageStage } from "./PublicPageStage";

interface EmbedViewProps {
  readonly link: EmbedProps;
}

function EmbedNotice({ kind }: { readonly kind: "expired" | "invalid" }) {
  const t = useTranslations("editor.embed");

  return (
    <main
      role="alert"
      className="flex min-h-0 flex-1 items-center justify-center p-6 text-center"
    >
      <p className="text-sm">{t(kind)}</p>
    </main>
  );
}

function EmbedError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("editor.load");

  return (
    <main
      role="alert"
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
    >
      <p className="text-sm">{t("error")}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {t("retry")}
      </Button>
    </main>
  );
}

function EmbedLoading() {
  const t = useTranslations("editor.load");

  return (
    <main
      role="status"
      aria-label={t("loading")}
      className="flex min-h-0 flex-1 items-center justify-center"
    >
      <Loader2 className="size-5 animate-spin text-brand motion-reduce:animate-none" />
    </main>
  );
}

function EmbedPage({ token }: { readonly token: string }) {
  const state = useEmbedPage(token);

  if (state.kind === "ready") {
    return (
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <PublicPageStage doc={state.doc} />
      </main>
    );
  }
  if (state.kind === "expired" || state.kind === "invalid") {
    return <EmbedNotice kind={state.kind} />;
  }
  if (state.kind === "error") return <EmbedError onRetry={state.retry} />;
  return <EmbedLoading />;
}

export function EmbedView({ link }: EmbedViewProps) {
  useStopZoom();

  return (
    <div
      id="pixel-app"
      className="flex h-full w-full flex-col overflow-hidden bg-bg text-text"
    >
      {link.kind === "ready" ? (
        <EmbedPage token={link.token} />
      ) : (
        <EmbedNotice kind={link.kind} />
      )}
    </div>
  );
}
