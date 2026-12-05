import { buildProjectShareUrl } from "@/config/routes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PROJECT_PROMPT_MAX_LENGTH } from "@/domain/project-prompt";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { cn } from "@/lib/utils";
import { useAccountGate } from "@/editor/hooks/useAccountGate";
import { useProject } from "@/editor/hooks/project/useProject";
import { useRenameProject } from "@/editor/hooks/project/useRenameProject";
import { useSetProjectCover } from "@/editor/hooks/project/useSetProjectCover";
import { useSetProjectPrompt } from "@/editor/hooks/project/useSetProjectPrompt";
import { useSetProjectVisibility } from "@/editor/hooks/project/useSetProjectVisibility";
import { ShareLinkField } from "./ShareLinkField";
import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

interface ProjectSettingsDialogProps {
  readonly projectId: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

interface SettingsFormProps {
  readonly projectId: string;
}

interface CoverOptionProps {
  readonly label: string;
  readonly isChecked: boolean;
  readonly onSelect: () => void;
}

function CoverOption({ label, isChecked, onSelect }: CoverOptionProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/60 motion-reduce:transition-none",
        isChecked
          ? "bg-selected font-medium text-text"
          : "text-subtle hover:bg-field-hover hover:text-text",
      )}
    >
      <input
        type="radio"
        name="project-cover"
        checked={isChecked}
        onChange={onSelect}
        className="size-3.5 accent-brand"
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </label>
  );
}

function NameInput({
  projectId,
  savedName,
}: SettingsFormProps & { readonly savedName: string }) {
  const t = useTranslations("editor.settings");
  const renameProject = useRenameProject();
  const [draft, setDraft] = useState(savedName);

  const commit = () => {
    const next = draft.trim();
    if (next === "" || next === savedName) {
      setDraft(savedName);
      return;
    }
    renameProject.mutate({ _id: projectId, name: next });
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor="project-settings-name">{t("name")}</Label>
      <Input
        id="project-settings-name"
        value={draft}
        maxLength={80}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
    </div>
  );
}

function NameField({ projectId }: SettingsFormProps) {
  const project = useProject(projectId);

  if (project.data === undefined) return null;
  return (
    <NameInput projectId={projectId} savedName={project.data.summary.name} />
  );
}

function CopyLinkButton({ projectId }: SettingsFormProps) {
  const t = useTranslations("editor.settings");
  const tToasts = useTranslations("toasts");
  const { copy } = useCopyToClipboard();
  const { runOrGate } = useAccountGate();
  const project = useProject(projectId);
  const summary = project.data?.summary;

  const handleCopyLink = () =>
    runOrGate("share", () =>
      copy(
        buildProjectShareUrl(
          window.location.origin,
          {
            projectId,
            projectSlug: summary?.slug ?? null,
            organizationSlug: summary?.organizationSlug ?? null,
          },
          true,
        ),
        tToasts("linkCopied"),
      ),
    );

  return (
    <Button
      variant="outline"
      size="sm"
      className="w-fit"
      onClick={handleCopyLink}
    >
      <Copy size={14} />
      {t("copyLink")}
    </Button>
  );
}

function VisibilityField({ projectId }: SettingsFormProps) {
  const t = useTranslations("editor.settings");
  const project = useProject(projectId);
  const setVisibility = useSetProjectVisibility();
  const { runOrGate } = useAccountGate();
  const isPublic = project.data?.summary.isPublic ?? false;

  const handleChange = (next: boolean) =>
    runOrGate("share", () =>
      setVisibility.mutate({ _id: projectId, isPublic: next }),
    );

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <Label htmlFor="project-settings-public">{t("public")}</Label>
          <p className="text-xs text-subtle">
            {isPublic ? t("publicOn") : t("publicOff")}
          </p>
        </div>
        <Switch
          id="project-settings-public"
          checked={isPublic}
          onCheckedChange={handleChange}
        />
      </div>
      {isPublic && <ShareLinkField projectId={projectId} />}
      {isPublic && <CopyLinkButton projectId={projectId} />}
    </div>
  );
}

function CoverField({ projectId }: SettingsFormProps) {
  const t = useTranslations("editor.settings");
  const project = useProject(projectId);
  const setCover = useSetProjectCover();
  const pages = (project.data?.doc.pages ?? []).filter(
    (page) => page.role !== "components",
  );
  const savedCover = project.data?.summary.coverPageId ?? null;
  const coverPageId = setCover.isPending
    ? setCover.variables.coverPageId
    : savedCover;
  const activeCover = pages.some((page) => page.id === coverPageId)
    ? coverPageId
    : null;

  const select = (pageId: string | null) =>
    setCover.mutate({ _id: projectId, coverPageId: pageId });

  return (
    <fieldset className="grid gap-1">
      <legend className="mb-1 text-sm leading-none font-medium">
        {t("cover")}
      </legend>
      <p className="mb-1 text-xs text-subtle">{t("coverHint")}</p>
      <div className="grid max-h-48 gap-0.5 overflow-y-auto">
        <CoverOption
          label={t("coverAuto")}
          isChecked={activeCover === null}
          onSelect={() => select(null)}
        />
        {pages.map((page) => (
          <CoverOption
            key={page.id}
            label={page.name}
            isChecked={activeCover === page.id}
            onSelect={() => select(page.id)}
          />
        ))}
      </div>
    </fieldset>
  );
}

function PromptInput({
  projectId,
  savedPrompt,
}: SettingsFormProps & { readonly savedPrompt: string }) {
  const t = useTranslations("editor.settings");
  const setPrompt = useSetProjectPrompt();
  const [draft, setDraft] = useState(savedPrompt);

  const commit = () => {
    const next = draft.trim();
    setDraft(next);
    if (next === savedPrompt) return;
    setPrompt.mutate({ _id: projectId, prompt: next });
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor="project-settings-prompt">{t("prompt")}</Label>
      <p className="text-xs text-subtle">{t("promptHint")}</p>
      <Textarea
        id="project-settings-prompt"
        value={draft}
        maxLength={PROJECT_PROMPT_MAX_LENGTH}
        placeholder={t("promptPlaceholder")}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
      />
    </div>
  );
}

function PromptField({ projectId }: SettingsFormProps) {
  const project = useProject(projectId);

  if (project.data === undefined) return null;
  return (
    <PromptInput
      projectId={projectId}
      savedPrompt={project.data.summary.prompt}
    />
  );
}

function SettingsForm({ projectId }: SettingsFormProps) {
  return (
    <div className="grid gap-5">
      <NameField projectId={projectId} />
      <PromptField projectId={projectId} />
      <VisibilityField projectId={projectId} />
      <CoverField projectId={projectId} />
    </div>
  );
}

export function ProjectSettingsDialog({
  projectId,
  open,
  onOpenChange,
}: ProjectSettingsDialogProps) {
  const t = useTranslations("editor.settings");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <SettingsForm projectId={projectId} />
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>{t("done")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
