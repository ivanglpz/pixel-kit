import { Loader2, Sparkles, Undo2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  useAgentEditBar,
  useTrackAgentEditSeen,
  type AgentEditBarState,
} from "@/editor/hooks/project/useAgentEditBar";

function UndoButton({ bar }: { readonly bar: AgentEditBarState }) {
  const t = useTranslations("editor.agentEdit");

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={bar.isUndoing}
      onClick={bar.onUndo}
    >
      {bar.isUndoing ? (
        <Loader2 className="animate-spin motion-reduce:animate-none" />
      ) : (
        <Undo2 />
      )}
      {bar.isUndoing ? t("undoing") : t("undo")}
    </Button>
  );
}

function AgentEditBarView({ bar }: { readonly bar: AgentEditBarState }) {
  const t = useTranslations("editor.agentEdit");
  const isLive = bar.phase === "live";

  useTrackAgentEditSeen(bar);

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-lg border bg-background py-1.5 pl-3 pr-1.5 text-sm shadow-md"
    >
      {isLive ? (
        <Loader2 className="size-4 animate-spin text-violet-400 motion-reduce:animate-none" />
      ) : (
        <Sparkles className="size-4 text-violet-400" />
      )}
      <span>{isLive ? t("live") : t("done", { count: bar.changedCount })}</span>
      {!isLive && bar.canUndo && <UndoButton bar={bar} />}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("dismiss")}
        onClick={bar.onDismiss}
      >
        <X />
      </Button>
    </div>
  );
}

export function AgentEditBar() {
  const bar = useAgentEditBar();

  if (bar === null) return null;
  return <AgentEditBarView key={bar.rev} bar={bar} />;
}
