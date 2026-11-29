import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Github, Twitter } from "lucide-react";
import Link from "next/link";

const COPY = {
  tagline: "A design editor for the web, and for your AI.",
  showcase: "Showcase",
  features: "Features",
  mcp: "MCP",
  login: "Log in",
  signup: "Sign up",
  copyright: "© Pixel Kit",
} as const;

const LINK_CLASS =
  "rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

const SOCIAL_CLASS =
  "flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function HomeFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-3">
          <PixelKitLogo />
          <p className="text-sm text-muted-foreground">{COPY.tagline}</p>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-6 gap-y-3"
        >
          <a href="#showcase" className={LINK_CLASS}>
            {COPY.showcase}
          </a>
          <a href="#features" className={LINK_CLASS}>
            {COPY.features}
          </a>
          <a href="#mcp" className={LINK_CLASS}>
            {COPY.mcp}
          </a>
          <Link href="/login" className={LINK_CLASS}>
            {COPY.login}
          </Link>
          <Link href="/signup" className={LINK_CLASS}>
            {COPY.signup}
          </Link>
          <div className="flex gap-2">
            <a
              href="https://github.com/ivanglpz"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className={SOCIAL_CLASS}
            >
              <Github className="size-4" />
            </a>
            <a
              href="https://x.com/ivanglpz"
              target="_blank"
              rel="noreferrer"
              aria-label="X"
              className={SOCIAL_CLASS}
            >
              <Twitter className="size-4" />
            </a>
          </div>
        </nav>
      </div>
      <div className="mx-auto max-w-6xl border-t border-border px-4 py-6 sm:px-6">
        <p className="text-xs text-muted-foreground">{COPY.copyright}</p>
      </div>
    </footer>
  );
}
