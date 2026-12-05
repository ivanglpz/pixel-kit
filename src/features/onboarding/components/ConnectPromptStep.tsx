import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { track } from "@/analytics/client";
import { buildProjectHref } from "@/config/routes";
import {
  browserPromptStorage,
  clearGalleryPrompt,
} from "@/utils/gallery-prompt";
import {
  buildPromptLink,
  connectClientLabel,
  type FeaturedConnectClient,
} from "@/domain/access-tokens";
import { CopyField } from "@/features/account";
import { ArrowRight, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ChangeEvent } from "react";
import { useState } from "react";
import type { ConnectTarget } from "../hooks/useConnectAi";
import type { SampleProject } from "../hooks/useSampleProject";
import { ConnectStep } from "./ConnectStep";

interface ConnectPromptStepProps {
  readonly client: FeaturedConnectClient;
  readonly target: ConnectTarget;
}

function SampleProjectNote({
  sample,
  isRemix,
}: {
  readonly sample: SampleProject;
  readonly isRemix: boolean;
}) {
  const t = useTranslations("onboarding.connect");
  const handleOpened = () => track("onboarding_sample_project_opened");

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <p className="text-2xs text-subtle">
        {isRemix
          ? t("remixReady", { project: sample.name })
          : t("sampleReady", { project: sample.name })}
      </p>
      <Link
        href={buildProjectHref(sample.id)}
        onClick={handleOpened}
        className="inline-flex items-center gap-1 rounded-sm text-2xs text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        {t("openSample")}
        <ArrowRight aria-hidden="true" className="size-3" />
      </Link>
    </div>
  );
}

function IdeaField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const t = useTranslations("onboarding.connect");
  const handleChange = (event: ChangeEvent<HTMLInputElement>) =>
    onChange(event.target.value);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="connect-ai-idea" className="text-2xs text-subtle">
        {t("ideaLabel")}
      </Label>
      <Input
        id="connect-ai-idea"
        value={value}
        maxLength={80}
        onChange={handleChange}
        className="h-8 text-xs md:text-xs"
      />
    </div>
  );
}

function OpenPromptButton({
  client,
  href,
}: {
  readonly client: FeaturedConnectClient;
  readonly href: string;
}) {
  const t = useTranslations("onboarding.connect");
  const handleOpened = () => track("onboarding_prompt_opened", { client });

  return (
    <Button
      asChild
      variant="outline"
      size="sm"
      className="self-start"
      onClick={handleOpened}
    >
      <a href={href}>
        <ExternalLink aria-hidden="true" />
        {t("openIn", { client: connectClientLabel(client) })}
      </a>
    </Button>
  );
}

function GalleryPromptNote() {
  const t = useTranslations("onboarding.connect");

  return <p className="text-2xs text-subtle">{t("galleryPromptNote")}</p>;
}

function buildDesignPrompt(
  t: ReturnType<typeof useTranslations<"onboarding.connect">>,
  idea: string,
  sample: SampleProject | null,
): string {
  const ideaText = idea.trim() || t("ideaDefault");
  return sample === null
    ? t("prompt", { idea: ideaText })
    : t("promptSample", { idea: ideaText, project: sample.name });
}

export function ConnectPromptStep({ client, target }: ConnectPromptStepProps) {
  const t = useTranslations("onboarding.connect");
  const [idea, setIdea] = useState(() => t("ideaDefault"));
  const { sample, isRemix, galleryPrompt } = target;

  const prompt = galleryPrompt ?? buildDesignPrompt(t, idea, sample);
  const promptLink = buildPromptLink(client, prompt);

  const handleCopied = () => {
    track("onboarding_prompt_copied", { client });
    if (galleryPrompt !== null) clearGalleryPrompt(browserPromptStorage());
  };

  return (
    <ConnectStep number={2} title={t("stepAsk")}>
      {sample !== null && (
        <SampleProjectNote sample={sample} isRemix={isRemix} />
      )}
      {galleryPrompt === null ? (
        <IdeaField value={idea} onChange={setIdea} />
      ) : (
        <GalleryPromptNote />
      )}
      <CopyField
        id="connect-ai-prompt"
        label={t("promptLabel")}
        value={prompt}
        copyLabel={t("copyPrompt")}
        copiedMessage={t("promptCopied")}
        display="code"
        autoFocus={false}
        onCopy={handleCopied}
      />
      {promptLink !== null && (
        <OpenPromptButton client={client} href={promptLink} />
      )}
    </ConnectStep>
  );
}
