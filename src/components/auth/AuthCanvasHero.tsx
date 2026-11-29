import { CanvasScene } from "@/components/canvas-art/CanvasScene";
import { DotGrid } from "@/components/canvas-art/DotGrid";
import { FakeToolbar } from "@/components/canvas-art/FakeToolbar";

export type AuthVariant = "login" | "signup";

interface AuthCanvasHeroProps {
  readonly variant: AuthVariant;
}

const CAPTIONS = {
  login: {
    title: "Pick up where you left off.",
    body: "Your frames, layers and pages are right where you left them.",
  },
  signup: {
    title: "Design together, pixel by pixel.",
    body: "Frames, shapes and layers in a canvas that runs in your browser.",
  },
} as const satisfies Record<AuthVariant, { title: string; body: string }>;

export function AuthCanvasHero({ variant }: AuthCanvasHeroProps) {
  const caption = CAPTIONS[variant];

  return (
    <div
      aria-hidden="true"
      className="relative h-36 shrink-0 overflow-hidden rounded-b-2xl border-b border-border bg-muted/40 lg:m-3 lg:h-auto lg:rounded-xl lg:border"
    >
      <DotGrid />
      <div className="absolute -top-1/4 -right-1/4 size-3/4 rounded-full bg-brand-soft blur-3xl" />
      <CanvasScene />
      <FakeToolbar className="top-5 max-lg:hidden" />
      <div className="absolute bottom-6 left-6 max-w-md rounded-xl border border-border bg-background/75 px-5 py-4 backdrop-blur-md max-lg:hidden">
        <p className="text-2xl font-semibold tracking-tight text-foreground">
          {caption.title}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{caption.body}</p>
      </div>
    </div>
  );
}
