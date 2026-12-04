import { ClipKeys } from "@/features/marketing/components/tutorials/ClipKeys";
import { LazyClipPlayer } from "@/features/marketing/components/tutorials/LazyClips";
import type { Clip } from "@/features/marketing/utils/docs-clips";
import { useTranslations } from "next-intl";

interface ClipCardProps {
  readonly clip: Clip;
}

export function ClipCard({ clip }: ClipCardProps) {
  const t = useTranslations("docs.clips.items");

  const title = t(`${clip.id}.title`);

  return (
    <article
      aria-labelledby={`clip-${clip.id}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
    >
      <LazyClipPlayer id={clip.id} title={title} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 id={`clip-${clip.id}`} className="font-semibold text-foreground">
            {title}
          </h3>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            {t(`${clip.id}.body`)}
          </p>
        </div>
        {clip.shortcuts.length > 0 && <ClipKeys shortcuts={clip.shortcuts} />}
      </div>
    </article>
  );
}
