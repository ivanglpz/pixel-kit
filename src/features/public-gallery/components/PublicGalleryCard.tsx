import { ProjectPreview } from "@/components/ProjectPreview";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { useSessionState } from "@/hooks/useSessionState";
import { track } from "@/analytics/client";
import type { PublicGalleryProject } from "@/domain/organization-visibility";
import { galleryRemixHref, mcpCtaHref } from "@/config/routes";
import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import {
  browserPromptStorage,
  saveGalleryPrompt,
} from "@/utils/gallery-prompt";
import { Copy, Sparkles } from "lucide-react";
import { currentDeviceType } from "@/utils/device-type";
import { useTranslations } from "next-intl";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import type { MouseEvent } from "react";
import { isPlainClick, opensEditableCopy } from "../utils/gallery-open";

interface PublicGalleryCardProps {
  readonly project: PublicGalleryProject;
  readonly now: Date;
}

function useGalleryOpen(projectId: string) {
  const router = useRouter();
  const session = useSessionState();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const deviceType = currentDeviceType();
    const editable = opensEditableCopy({
      deviceType,
      session,
      isPlainClick: isPlainClick(event),
    });
    track("gallery_project_opened", { device_type: deviceType, editable });
    if (!editable) return;
    event.preventDefault();
    void router.push(galleryRemixHref(projectId));
  };

  const handleAuxClick = () => {
    track("gallery_project_opened", {
      device_type: currentDeviceType(),
      editable: false,
    });
  };

  return { handleClick, handleAuxClick };
}

function GalleryCardThumb({ previewUrl }: { readonly previewUrl: string }) {
  return (
    <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-field">
      <ProjectPreview
        previewUrl={previewUrl}
        imageClassName="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        iconClassName="size-8"
      />
    </div>
  );
}

function GalleryCardCaption({
  name,
  editedLabel,
}: {
  readonly name: string;
  readonly editedLabel: string | null;
}) {
  return (
    <div className="flex flex-col gap-0.5 p-3">
      <p title={name} className="truncate text-xs font-semibold text-text">
        {name}
      </p>
      {editedLabel !== null && (
        <p className="truncate text-2xs text-subtle tabular-nums">
          {editedLabel}
        </p>
      )}
    </div>
  );
}

function GalleryCardPrompt({ prompt }: { readonly prompt: string }) {
  const t = useTranslations("publicGallery");
  const session = useSessionState();
  const { copyThen } = useCopyToClipboard();

  const handleCopy = () =>
    copyThen(prompt, t("promptCopied"), () => track("gallery_prompt_copied"));

  const handleRemix = () => {
    saveGalleryPrompt(browserPromptStorage(), prompt);
    track("gallery_remix_with_agent_clicked", {
      signed_in: session === "signed-in",
    });
  };

  return (
    <div className="flex flex-col gap-2 border-t border-edge p-3">
      <p className="text-2xs font-medium text-subtle">{t("promptLabel")}</p>
      <p className="line-clamp-3 text-xs text-text">{prompt}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
          <Copy aria-hidden="true" />
          {t("copyPrompt")}
        </Button>
        <Button asChild size="sm" onClick={handleRemix}>
          <Link href={mcpCtaHref(session)}>
            <Sparkles aria-hidden="true" />
            {t("remixWithAgent")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function PublicGalleryCard({ project, now }: PublicGalleryCardProps) {
  const t = useTranslations("publicGallery");
  const { formatEditedAt } = usePastDateFormat();
  const open = useGalleryOpen(project.id);

  const name = project.name.trim() === "" ? t("untitled") : project.name;
  const edited =
    project.updatedAt === null ? null : formatEditedAt(project.updatedAt, now);

  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-edge bg-panel transition-[border-color,box-shadow] duration-150 hover:border-line-muted hover:shadow-sm motion-reduce:transition-none">
      <Link
        href={project.path as Route}
        aria-label={t("openDesign", { name })}
        onClick={open.handleClick}
        onAuxClick={open.handleAuxClick}
        className="group flex flex-col outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        <GalleryCardThumb previewUrl={project.previewUrl} />
        <GalleryCardCaption
          name={name}
          editedLabel={edited === null ? null : edited.label}
        />
      </Link>
      {project.prompt !== "" && <GalleryCardPrompt prompt={project.prompt} />}
    </li>
  );
}
