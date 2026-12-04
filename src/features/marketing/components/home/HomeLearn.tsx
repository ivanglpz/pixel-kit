import { LazyClipPlayer } from "@/features/marketing/components/tutorials/LazyClips";
import { TutorialCards } from "@/features/marketing/components/tutorials/TutorialCards";
import { Button } from "@/components/ui/button";
import { TUTORIALS_PATH } from "@/config/tutorials";
import { type ClipId } from "@/features/marketing/utils/docs-clips";
import { buildGuestHref } from "@/config/routes";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

const LANDING_CLIPS: readonly ClipId[] = [
  "frame",
  "variables-combine",
  "mcp-token",
];

function LandingClips() {
  const t = useTranslations("landing.learn");
  const tItems = useTranslations("docs.clips.items");

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-4 md:grid-cols-3">
        {LANDING_CLIPS.map((id) => (
          <li key={id} className="flex flex-col gap-2">
            <LazyClipPlayer id={id} title={tItems(`${id}.title`)} />
            <p className="text-sm font-medium text-foreground">
              {tItems(`${id}.title`)}
            </p>
          </li>
        ))}
      </ul>
      <Link
        href={TUTORIALS_PATH}
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-sm font-medium text-brand outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {t("allClips")}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}

function LearnActions() {
  const t = useTranslations("landing.learn");

  return (
    <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
      <Button asChild size="lg" className="max-sm:w-full">
        <Link href={buildGuestHref()}>
          {t("primaryCta")}
          <ArrowRight />
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline" className="max-sm:w-full">
        <Link href={TUTORIALS_PATH}>{t("allTutorials")}</Link>
      </Button>
    </div>
  );
}

export function HomeLearn() {
  const t = useTranslations("landing.learn");

  return (
    <section
      id="learn"
      aria-labelledby="learn-title"
      className="scroll-mt-14 py-20 sm:py-28"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
            <h2
              id="learn-title"
              className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              {t("title")}
            </h2>
            <p className="mt-4 text-lg text-pretty text-muted-foreground">
              {t("description")}
            </p>
          </div>
          <LearnActions />
        </div>
        <LandingClips />
        <TutorialCards />
      </div>
    </section>
  );
}
