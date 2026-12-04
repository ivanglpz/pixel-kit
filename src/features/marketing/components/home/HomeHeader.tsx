import { LOGIN_PATH } from "@/config/trust";
import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Button } from "@/components/ui/button";
import { TUTORIALS_PATH } from "@/config/tutorials";
import { buildGuestHref } from "@/config/routes";
import { useTranslations } from "next-intl";
import Link from "next/link";

const NAV_LINKS = [
  { href: "/#showcase", labelKey: "showcase" },
  { href: "/#features", labelKey: "features" },
  { href: "/#mcp", labelKey: "mcp" },
  { href: "/#teams", labelKey: "teams" },
  { href: TUTORIALS_PATH, labelKey: "docs" },
] as const;

function HeaderNav() {
  const t = useTranslations("landing.header");

  return (
    <nav
      aria-label={t("mainNav")}
      className="ml-6 flex items-center gap-6 max-md:hidden"
    >
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {t(link.labelKey)}
        </Link>
      ))}
    </nav>
  );
}

function HeaderActions() {
  const t = useTranslations("landing.header");
  const tCommon = useTranslations("common");

  return (
    <div className="ml-auto flex items-center gap-1.5">
      <Button asChild variant="ghost" size="sm">
        <Link href={LOGIN_PATH}>{tCommon("login")}</Link>
      </Button>
      <Button asChild size="sm">
        <Link href={buildGuestHref()}>{t("tryEditor")}</Link>
      </Button>
    </div>
  );
}

export function HomeHeader() {
  const t = useTranslations("landing.header");
  const tCommon = useTranslations("common");

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only rounded-md bg-background px-3 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:ring-[3px] focus:ring-ring/50"
      >
        {t("skip")}
      </a>
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={tCommon("homeLink")}
          className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <PixelKitLogo />
        </Link>
        <HeaderNav />
        <HeaderActions />
      </div>
    </header>
  );
}
