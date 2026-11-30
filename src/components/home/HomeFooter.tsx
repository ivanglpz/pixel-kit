import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Github, Twitter } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { MCP_GUIDE_PATH } from "@/utils/accessTokens";

const LINK_CLASS =
  "rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

const SOCIAL_CLASS =
  "flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function HomeFooter() {
  const t = useTranslations("landing.footer");
  const tHeader = useTranslations("landing.header");
  const tCommon = useTranslations("common");

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-3">
          <PixelKitLogo />
          <p className="text-sm text-muted-foreground">{t("tagline")}</p>
        </div>
        <nav
          aria-label={t("nav")}
          className="flex flex-wrap items-center gap-x-6 gap-y-3"
        >
          <Link href="/#showcase" className={LINK_CLASS}>
            {tHeader("showcase")}
          </Link>
          <Link href="/#features" className={LINK_CLASS}>
            {tHeader("features")}
          </Link>
          <Link href="/#mcp" className={LINK_CLASS}>
            {tHeader("mcp")}
          </Link>
          <Link href={MCP_GUIDE_PATH} className={LINK_CLASS}>
            {tHeader("docs")}
          </Link>
          <Link href="/login" className={LINK_CLASS}>
            {tCommon("login")}
          </Link>
          <Link href="/signup" className={LINK_CLASS}>
            {tCommon("signup")}
          </Link>
          <Link href="/privacy" className={LINK_CLASS}>
            {t("privacy")}
          </Link>
          <Link href="/terms" className={LINK_CLASS}>
            {t("terms")}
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
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-t border-border px-4 py-6 sm:px-6">
        <p className="text-xs text-muted-foreground">{t("copyright")}</p>
        <LocaleSwitcher />
      </div>
    </footer>
  );
}
