import { track } from "@/analytics/client";
import { remixEntryHref } from "@/config/routes";
import { useSessionState } from "@/hooks/useSessionState";
import {
  showcaseImageSrc,
  type RemixableShowcaseDesign,
} from "@/utils/showcase";
import { useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";

interface TemplateCardProps {
  readonly design: RemixableShowcaseDesign;
}

const IMAGE_SIZES = "(min-width: 1024px) 220px, (min-width: 480px) 50vw, 100vw";

export function TemplateCard({ design }: TemplateCardProps) {
  const t = useTranslations("onboarding.welcome");
  const session = useSessionState();

  const handleClick = () => {
    track("onboarding_path_chosen", { path: "template" });
    track("remix_clicked", {
      source: "onboarding",
      signed_in: session === "signed-in",
      goal: "edit",
    });
  };

  return (
    <li>
      <Link
        href={remixEntryHref(design.projectId, session)}
        aria-label={t("useTemplateLabel", { name: design.title })}
        onClick={handleClick}
        className="group flex flex-col overflow-hidden rounded-lg border border-edge bg-panel outline-none transition-colors hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        <span className="block aspect-4/3 overflow-hidden bg-field">
          <Image
            src={showcaseImageSrc(design.slug)}
            alt=""
            width={design.width}
            height={design.height}
            sizes={IMAGE_SIZES}
            className="size-full object-cover object-top"
          />
        </span>
        <span className="flex flex-col gap-0.5 px-3 py-2">
          <span title={design.title} className="truncate text-xs font-medium">
            {design.title}
          </span>
          <span className="text-2xs text-subtle">{t("useTemplate")}</span>
        </span>
      </Link>
    </li>
  );
}
