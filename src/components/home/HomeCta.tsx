import { DotGrid } from "@/components/canvas-art/DotGrid";
import { Floating } from "@/components/canvas-art/Floating";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

const COPY = {
  title: "Start designing, or let your AI start for you.",
  description:
    "Create a free account, open your first canvas and connect your coding agent in a minute.",
  primaryCta: "Create free account",
  secondaryCta: "Log in",
} as const;

function CornerShapes() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 360"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 size-full max-sm:hidden"
    >
      <Floating delay={0} duration={7}>
        <circle
          cx={900}
          cy={70}
          r={44}
          className="fill-chart-2"
          opacity={0.85}
        />
      </Floating>
      <Floating delay={0.6} duration={8}>
        <polygon
          points="70,320 160,320 115,240"
          className="fill-chart-1"
          opacity={0.85}
        />
      </Floating>
      <Floating delay={1.2} duration={9}>
        <rect
          x={60}
          y={40}
          width={96}
          height={64}
          rx={20}
          className="fill-chart-4"
          opacity={0.85}
        />
      </Floating>
      <Floating delay={1.8} duration={6.5}>
        <rect
          x={840}
          y={250}
          width={80}
          height={56}
          className="fill-none stroke-brand"
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      </Floating>
    </svg>
  );
}

export function HomeCta() {
  return (
    <section aria-labelledby="cta-title" className="pb-20 sm:pb-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-muted/40 px-6 py-16 text-center sm:py-20">
          <DotGrid className="-z-10" />
          <div className="absolute top-1/2 left-1/2 -z-10 size-96 -translate-1/2 rounded-full bg-brand-soft blur-3xl" />
          <CornerShapes />
          <h2
            id="cta-title"
            className="mx-auto max-w-xl text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {COPY.title}
          </h2>
          <p className="mx-auto mt-4 max-w-md text-lg text-pretty text-muted-foreground">
            {COPY.description}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="max-sm:w-full">
              <Link href="/signup">
                {COPY.primaryCta}
                <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="max-sm:w-full"
            >
              <Link href="/login">{COPY.secondaryCta}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
