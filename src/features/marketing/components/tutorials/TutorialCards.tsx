import { TUTORIAL_SLUGS, tutorialPath } from "@/config/tutorials";
import { TUTORIAL_ICONS } from "@/features/marketing/utils/tutorial-icons";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

export function TutorialCards() {
  const t = useTranslations("docs.tutorials");

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {TUTORIAL_SLUGS.map((slug) => {
        const Icon = TUTORIAL_ICONS[slug];
        return (
          <li key={slug}>
            <Link
              href={tutorialPath(slug)}
              className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 text-left shadow-sm outline-none transition-colors hover:border-brand focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Icon aria-hidden="true" className="size-4.5" />
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                {t(`${slug}.title`)}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                />
              </span>
              <span className="text-sm text-pretty text-muted-foreground">
                {t(`${slug}.summary`)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
