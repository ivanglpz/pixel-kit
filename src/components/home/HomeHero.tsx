import { DotGrid } from "@/components/canvas-art/DotGrid";
import { Button } from "@/components/ui/button";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { buildGuestHref } from "@/utils/organizationRoutes";
import { HeroEditorMock } from "./HeroEditorMock";

const UNDERLINE_PATH = "M2 9 C 30 2, 60 2, 88 7 S 140 12, 178 4";

function HeadlineUnderline() {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 14"
      preserveAspectRatio="none"
      className="absolute -bottom-2 left-0 h-3 w-full sm:-bottom-3 sm:h-4"
    >
      <motion.path
        d={UNDERLINE_PATH}
        className="fill-none stroke-brand"
        strokeWidth={3}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        initial={{ strokeDashoffset: 1 }}
        animate={{ strokeDashoffset: 0 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: 0.8, delay: 0.3, ease: "easeInOut" }
        }
      />
    </svg>
  );
}

export function HomeHero() {
  const t = useTranslations("landing.hero");

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden"
    >
      <DotGrid className="-z-10 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="absolute -top-32 -left-24 -z-10 size-96 rounded-full bg-brand-soft blur-3xl" />
      <div className="absolute top-1/2 -right-24 -z-10 size-[28rem] rounded-full bg-brand-soft blur-3xl" />
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 pb-20 text-center sm:px-6 sm:pt-24 sm:pb-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-brand" />
          {t("pill")}
        </span>
        <h1
          id="hero-title"
          className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-6xl"
        >
          {t("titleStart")}{" "}
          <span className="relative inline-block">
            {t("titleEnd")}
            <HeadlineUnderline />
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-pretty text-muted-foreground">
          {t("description")}
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button asChild size="lg" className="max-sm:w-full">
            <Link href={buildGuestHref()}>
              {t("primaryCta")}
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="max-sm:w-full">
            <a href="#showcase">{t("secondaryCta")}</a>
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">{t("note")}</p>
        <div className="mt-14 w-full">
          <HeroEditorMock />
        </div>
      </div>
    </section>
  );
}
