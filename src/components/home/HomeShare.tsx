import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Check, Globe, Maximize2, Minus, Plus } from "lucide-react";
import Image from "next/image";
import { findShowcaseDesign, showcaseAlt, showcaseImageSrc } from "./showcase";

const COPY = {
  eyebrow: "Share",
  title: "Share a link, not a file.",
  description:
    "Send anyone a public link to your project. It opens straight in the browser, drawn by the same renderer as the editor.",
  url: "pixel-kit.vercel.app/project/…",
  readOnly: "View only",
  fit: "Fit",
  zoom: "100%",
} as const;

const SHARE_POINTS = [
  "No account needed to view it.",
  "Fit to screen, zoom in and pan around.",
  "View only: nobody can change your design.",
] as const;

const PREVIEW_DESIGN = findShowcaseDesign("kicks");

function SharePreview() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
        </span>
        <span className="ml-2 flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-2xs text-muted-foreground">
          <Globe aria-hidden="true" className="size-3 shrink-0" />
          <span className="truncate">{COPY.url}</span>
        </span>
      </div>
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <PixelKitLogo />
        <span className="ml-1 truncate text-xs font-medium text-foreground max-sm:hidden">
          {PREVIEW_DESIGN.title}
        </span>
        <span className="rounded-md bg-muted px-1.5 py-0.5 text-2xs text-muted-foreground">
          {COPY.readOnly}
        </span>
        <span aria-hidden="true" className="ml-auto flex items-center gap-1">
          <span className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-2xs text-muted-foreground">
            <Maximize2 className="size-3" />
            {COPY.fit}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-1.5 py-0.5 text-2xs text-muted-foreground tabular-nums">
            <Minus className="size-3" />
            {COPY.zoom}
            <Plus className="size-3" />
          </span>
        </span>
      </div>
      <div className="bg-muted/40 p-4 sm:p-6">
        <Image
          src={showcaseImageSrc(PREVIEW_DESIGN.slug)}
          alt={showcaseAlt(PREVIEW_DESIGN)}
          width={PREVIEW_DESIGN.width}
          height={PREVIEW_DESIGN.height}
          sizes="(min-width: 1024px) 520px, 100vw"
          loading="lazy"
          className="h-auto w-full rounded-lg shadow-md"
        />
      </div>
    </div>
  );
}

export function HomeShare() {
  return (
    <section
      id="share"
      aria-labelledby="share-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div className="lg:order-2">
          <p className="text-sm font-medium text-brand">{COPY.eyebrow}</p>
          <h2
            id="share-title"
            className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {COPY.title}
          </h2>
          <p className="mt-4 max-w-lg text-lg text-pretty text-muted-foreground">
            {COPY.description}
          </p>
          <ul className="mt-8 flex flex-col gap-3">
            {SHARE_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 text-foreground"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft">
                  <Check aria-hidden="true" className="size-3 text-brand" />
                </span>
                <span className="text-sm sm:text-base">{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:order-1">
          <SharePreview />
        </div>
      </div>
    </section>
  );
}
