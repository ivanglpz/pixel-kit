import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "#showcase", label: "Showcase" },
  { href: "#features", label: "Features" },
  { href: "#mcp", label: "MCP" },
  { href: "#teams", label: "Teams" },
] as const;

const COPY = {
  skip: "Skip to content",
  home: "Pixel kit home",
  login: "Log in",
  signup: "Sign up",
} as const;

export function HomeHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only rounded-md bg-background px-3 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:ring-[3px] focus:ring-ring/50"
      >
        {COPY.skip}
      </a>
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={COPY.home}
          className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <PixelKitLogo />
        </Link>
        <nav
          aria-label="Main"
          className="ml-6 flex items-center gap-6 max-md:hidden"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">{COPY.login}</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/signup">{COPY.signup}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
