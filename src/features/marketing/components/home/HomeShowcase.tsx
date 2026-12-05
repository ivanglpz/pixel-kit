import { RemixButton } from "@/features/projects";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ChevronDown, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { projectSharePath } from "@/config/seo";
import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  SHOWCASE_DESIGNS,
  showcaseImageSrc,
  type ShowcaseDesign,
} from "@/utils/showcase";
import { useShowcaseText } from "@/features/marketing/hooks/useShowcaseText";

const MOBILE_VISIBLE_COUNT = 6;
const EAGER_COUNT = 3;
const IMAGE_SIZES = "(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw";

function ShowcaseImageFrame({
  design,
  children,
}: {
  readonly design: ShowcaseDesign;
  readonly children: ReactNode;
}) {
  const t = useTranslations("remix");
  const frameClass = "block overflow-hidden border-b border-border bg-muted/40";

  if (design.projectId === null) {
    return <div className={frameClass}>{children}</div>;
  }
  return (
    <Link
      href={
        projectSharePath({ kind: "id", projectId: design.projectId }) as Route
      }
      aria-label={t("viewDesign", { name: design.title })}
      className={cn(
        frameClass,
        "group outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-inset",
      )}
    >
      {children}
    </Link>
  );
}

function ShowcaseCaption({ design }: { readonly design: ShowcaseDesign }) {
  const t = useTranslations("landing.showcase");
  const { kindLabel } = useShowcaseText();

  return (
    <figcaption className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p
          title={design.title}
          className="truncate text-sm font-medium text-foreground"
        >
          {design.title}
        </p>
        <p className="text-xs text-muted-foreground">
          {kindLabel(design.kind)}
        </p>
      </div>
      {design.projectId === null ? (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-2xs font-medium text-brand">
          <Sparkles aria-hidden="true" className="size-3" />
          {t("badge")}
        </span>
      ) : (
        <RemixButton
          projectId={design.projectId}
          name={design.title}
          source="showcase"
          goal="edit"
          variant="outline"
          size="sm"
          className="shrink-0"
        />
      )}
    </figcaption>
  );
}

interface ShowcaseCardProps {
  readonly design: ShowcaseDesign;
  readonly index: number;
  readonly expanded: boolean;
}

function ShowcaseCard({ design, index, expanded }: ShowcaseCardProps) {
  const { imageAlt } = useShowcaseText();

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4 }}
      className={cn(
        "mb-4 break-inside-avoid",
        !expanded && index >= MOBILE_VISIBLE_COUNT && "max-sm:hidden",
      )}
    >
      <figure className="overflow-hidden rounded-2xl border border-border bg-card">
        <ShowcaseImageFrame design={design}>
          <Image
            src={showcaseImageSrc(design.slug)}
            alt={imageAlt(design)}
            width={design.width}
            height={design.height}
            sizes={IMAGE_SIZES}
            loading={index < EAGER_COUNT ? "eager" : "lazy"}
            className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </ShowcaseImageFrame>
        <ShowcaseCaption design={design} />
      </figure>
    </motion.li>
  );
}

function ShowcaseHeading() {
  const t = useTranslations("landing.showcase");

  return (
    <div className="max-w-2xl">
      <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
      <h2
        id="showcase-title"
        className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
      >
        {t("title")}
      </h2>
      <p className="mt-4 text-lg text-pretty text-muted-foreground">
        {t("description")}
      </p>
    </div>
  );
}

function ExpandToggle({
  expanded,
  onToggle,
}: {
  readonly expanded: boolean;
  readonly onToggle: () => void;
}) {
  const t = useTranslations("landing.showcase");

  return (
    <div className="mt-2 flex justify-center sm:hidden">
      <Button
        variant="outline"
        aria-controls="showcase-grid"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        {expanded ? t("showLess") : t("showAll")}
        <ChevronDown className={cn(expanded && "rotate-180")} />
      </Button>
    </div>
  );
}

export function HomeShowcase() {
  const [expanded, setExpanded] = useState(false);
  const hiddenCount = SHOWCASE_DESIGNS.length - MOBILE_VISIBLE_COUNT;

  return (
    <section
      id="showcase"
      aria-labelledby="showcase-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ShowcaseHeading />
        <ul
          id="showcase-grid"
          className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3"
        >
          {SHOWCASE_DESIGNS.map((design, index) => (
            <ShowcaseCard
              key={design.slug}
              design={design}
              index={index}
              expanded={expanded}
            />
          ))}
        </ul>
        {hiddenCount > 0 && (
          <ExpandToggle
            expanded={expanded}
            onToggle={() => setExpanded(!expanded)}
          />
        )}
      </div>
    </section>
  );
}
