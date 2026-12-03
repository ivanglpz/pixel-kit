import { Button } from "@/components/ui/button";
import { track } from "@/analytics/client";
import type { OnboardingPath } from "@/analytics/events";
import { buildConnectHref, buildHomeHref } from "@/config/routes";
import {
  ONBOARDING_TEMPLATE_COUNT,
  pickOnboardingTemplates,
  SHOWCASE_DESIGNS,
} from "@/utils/showcase";
import type { LucideIcon } from "lucide-react";
import { ArrowDown, ArrowRight, Copy, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Route } from "next";
import Link from "next/link";
import { TemplateCard } from "./TemplateCard";

const TEMPLATES_SECTION_ID = "templates";

const TEMPLATES = pickOnboardingTemplates(
  SHOWCASE_DESIGNS,
  ONBOARDING_TEMPLATE_COUNT,
);

function PathCard({
  href,
  icon: Icon,
  actionIcon: ActionIcon,
  title,
  description,
  action,
  onClick,
}: {
  readonly href: Route | `#${string}`;
  readonly icon: LucideIcon;
  readonly actionIcon: LucideIcon;
  readonly title: string;
  readonly description: string;
  readonly action: string;
  readonly onClick: (() => void) | null;
}) {
  const handleClick = () => onClick?.();

  return (
    <Link
      href={href}
      onClick={handleClick}
      className="flex flex-col gap-3 rounded-xl border border-edge bg-panel p-5 outline-none transition-colors hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-subtle">{description}</span>
      </span>
      <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-brand">
        {action}
        <ActionIcon aria-hidden="true" className="size-3.5" />
      </span>
    </Link>
  );
}

type ChoosePath = (path: OnboardingPath) => () => void;

function WelcomePathCards({ choose }: { readonly choose: ChoosePath }) {
  const t = useTranslations("onboarding.welcome");
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <PathCard
        href={buildConnectHref()}
        icon={Sparkles}
        actionIcon={ArrowRight}
        title={t("mcpTitle")}
        description={t("mcpDescription")}
        action={t("mcpAction")}
        onClick={choose("mcp")}
      />
      {TEMPLATES.length > 0 && (
        <PathCard
          href={`#${TEMPLATES_SECTION_ID}`}
          icon={Copy}
          actionIcon={ArrowDown}
          title={t("templateTitle")}
          description={t("templateDescription")}
          action={t("templateAction")}
          onClick={null}
        />
      )}
    </div>
  );
}

function TemplatesSection() {
  const t = useTranslations("onboarding.welcome");
  return (
    <section
      id={TEMPLATES_SECTION_ID}
      aria-labelledby="templates-heading"
      className="flex scroll-mt-6 flex-col gap-4"
    >
      <h2 id="templates-heading" className="text-sm font-semibold">
        {t("templatesHeading")}
      </h2>
      <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {TEMPLATES.map((design) => (
          <TemplateCard key={design.slug} design={design} />
        ))}
      </ul>
    </section>
  );
}

export function WelcomeView() {
  const t = useTranslations("onboarding.welcome");

  const choose: ChoosePath = (path) => () =>
    track("onboarding_path_chosen", { path });

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-base font-semibold">{t("title")}</h1>
          <p className="text-xs text-subtle">{t("subtitle")}</p>
        </header>
        <WelcomePathCards choose={choose} />
        {TEMPLATES.length > 0 && <TemplatesSection />}
        <div className="flex justify-center">
          <Button asChild variant="link" size="sm" className="text-subtle">
            <Link href={buildHomeHref()} onClick={choose("skip")}>
              {t("skip")}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
