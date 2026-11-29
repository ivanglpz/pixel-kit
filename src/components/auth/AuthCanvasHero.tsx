import { DotGrid } from "@/components/canvas-art/DotGrid";
import {
  findShowcaseDesign,
  showcaseImageSrc,
  type ShowcaseDesign,
  type ShowcaseSlug,
} from "@/components/home/showcase";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import Image from "next/image";

export type AuthVariant = "login" | "signup";

interface AuthCanvasHeroProps {
  readonly variant: AuthVariant;
}

interface CollageCard {
  readonly design: ShowcaseDesign;
  readonly className: string;
}

const COPY = {
  badge: "Designed by AI with the Pixel Kit MCP",
} as const;

const CAPTIONS = {
  login: {
    title: "Pick up where you left off.",
    body: "Your pages, layers and AI-made designs are right where you left them.",
  },
  signup: {
    title: "Design it yourself, or let AI do it.",
    body: "A native canvas in your browser, with an MCP server for Claude Code, Codex, Cursor and VS Code.",
  },
} as const satisfies Record<AuthVariant, { title: string; body: string }>;

const COLLAGE_SLUGS = {
  login: ["metricly", "neo", "wander"],
  signup: ["kawaii-heart-cafe", "kicks", "violet-bloom"],
} as const satisfies Record<AuthVariant, readonly ShowcaseSlug[]>;

const CARD_POSITIONS = [
  "top-[8%] left-[6%] w-[62%] -rotate-3",
  "top-[22%] right-[5%] w-[58%] rotate-3",
  "top-[40%] left-[16%] w-[56%] -rotate-1",
] as const;

function collageCards(variant: AuthVariant): readonly CollageCard[] {
  return COLLAGE_SLUGS[variant].map((slug, index) => ({
    design: findShowcaseDesign(slug),
    className: CARD_POSITIONS[index],
  }));
}

export function AuthCanvasHero({ variant }: AuthCanvasHeroProps) {
  const caption = CAPTIONS[variant];
  const cards = collageCards(variant);
  const [mobileCard] = cards;

  return (
    <div
      aria-hidden="true"
      className="relative h-36 shrink-0 overflow-hidden rounded-b-2xl border-b border-border bg-muted/40 lg:m-3 lg:h-auto lg:rounded-xl lg:border"
    >
      <DotGrid />
      <div className="absolute -top-1/4 -right-1/4 size-3/4 rounded-full bg-brand-soft blur-3xl" />
      {mobileCard && (
        <Image
          src={showcaseImageSrc(mobileCard.design.slug)}
          alt=""
          fill
          sizes="(min-width: 1024px) 1px, 100vw"
          priority
          className="object-cover object-top opacity-90 lg:hidden"
        />
      )}
      <div className="absolute inset-0 max-lg:hidden">
        {cards.map(({ design, className }, index) => (
          <motion.div
            key={design.slug}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 + index * 0.12 }}
            className={cn(
              "absolute overflow-hidden rounded-xl border border-border bg-card shadow-xl motion-reduce:rotate-0",
              className,
            )}
          >
            <Image
              src={showcaseImageSrc(design.slug)}
              alt=""
              width={design.width}
              height={design.height}
              sizes="(min-width: 1024px) 40vw, 1px"
              priority={index === 0}
              className="h-auto w-full"
            />
          </motion.div>
        ))}
      </div>
      <div className="absolute bottom-6 left-6 max-w-md rounded-xl border border-border bg-background/80 px-5 py-4 backdrop-blur-md max-lg:hidden">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
          <Sparkles className="size-3.5" />
          {COPY.badge}
        </span>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {caption.title}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{caption.body}</p>
      </div>
    </div>
  );
}
