import { Button } from "@/components/ui/button";
import { track } from "@/analytics/client";
import { buildProjectHref } from "@/config/routes";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ConnectTarget } from "../hooks/useConnectAi";

interface SampleProjectBannerProps {
  readonly target: ConnectTarget;
}

export function SampleProjectBanner({ target }: SampleProjectBannerProps) {
  const t = useTranslations("onboarding.connect");
  const { sample, isRemix } = target;
  if (sample === null) return null;

  const handleOpened = () => track("onboarding_sample_project_opened");

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-edge bg-panel p-4">
      <p className="min-w-0 flex-1 text-xs">
        {isRemix
          ? t("remixReady", { project: sample.name })
          : t("sampleReady", { project: sample.name })}
      </p>
      <Button asChild size="sm">
        <Link href={buildProjectHref(sample.id)} onClick={handleOpened}>
          {t("openSample")}
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
