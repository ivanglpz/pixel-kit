import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ChevronDown, Sparkles } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import {
  SHOWCASE_DESIGNS,
  SHOWCASE_KIND_LABELS,
  showcaseAlt,
  showcaseImageSrc,
} from "./showcase";

const COPY = {
  eyebrow: "Showcase",
  title: "Designed by AI, right on the canvas.",
  description:
    "Every screen below was built by an AI agent through the Pixel Kit MCP server: real, editable frames, text, icons and layers.",
  badge: "Made with MCP",
  showAll: "Show all designs",
  showLess: "Show fewer designs",
} as const;

const MOBILE_VISIBLE_COUNT = 6;
const EAGER_COUNT = 3;
const IMAGE_SIZES = "(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw";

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
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-brand">{COPY.eyebrow}</p>
          <h2
            id="showcase-title"
            className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {COPY.title}
          </h2>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            {COPY.description}
          </p>
        </div>
        <ul
          id="showcase-grid"
          className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3"
        >
          {SHOWCASE_DESIGNS.map((design, index) => (
            <motion.li
              key={design.slug}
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
                <div className="border-b border-border bg-muted/40">
                  <Image
                    src={showcaseImageSrc(design.slug)}
                    alt={showcaseAlt(design)}
                    width={design.width}
                    height={design.height}
                    sizes={IMAGE_SIZES}
                    loading={index < EAGER_COUNT ? "eager" : "lazy"}
                    className="h-auto w-full"
                  />
                </div>
                <figcaption className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p
                      title={design.title}
                      className="truncate text-sm font-medium text-foreground"
                    >
                      {design.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {SHOWCASE_KIND_LABELS[design.kind]}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-2xs font-medium text-brand">
                    <Sparkles aria-hidden="true" className="size-3" />
                    {COPY.badge}
                  </span>
                </figcaption>
              </figure>
            </motion.li>
          ))}
        </ul>
        {hiddenCount > 0 && (
          <div className="mt-2 flex justify-center sm:hidden">
            <Button
              variant="outline"
              aria-controls="showcase-grid"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? COPY.showLess : COPY.showAll}
              <ChevronDown className={cn(expanded && "rotate-180")} />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
