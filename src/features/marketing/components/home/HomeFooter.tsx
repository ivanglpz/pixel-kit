import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Github, Twitter } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { DOCS_PATH } from "@/config/docs";
import { CONNECT_AI_PATH, SECURITY_PATH } from "@/config/trust";

const LINK_CLASS =
  "rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

const SOCIAL_CLASS =
  "flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50";

function SocialLinks() {
  return (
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
  );
}

const TRUST_LINKS = [
  { href: SECURITY_PATH, key: "security" },
  { href: CONNECT_AI_PATH, key: "connect" },
  { href: "/privacy", key: "privacy" },
  { href: "/terms", key: "terms" },
] as const;

function TrustNav() {
  const t = useTranslations("landing.footer");

  return (
    <>
      {TRUST_LINKS.map((link) => (
        <Link key={link.key} href={link.href} className={LINK_CLASS}>
          {t(link.key)}
        </Link>
      ))}
    </>
  );
}

function FooterNav() {
  const t = useTranslations("landing.footer");
  const tHeader = useTranslations("landing.header");
  const tCommon = useTranslations("common");

  return (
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
      <Link href={DOCS_PATH} className={LINK_CLASS}>
        {tHeader("docs")}
      </Link>
      <Link href="/login" className={LINK_CLASS}>
        {tCommon("login")}
      </Link>
      <Link href="/login" className={LINK_CLASS}>
        {tCommon("signup")}
      </Link>
      <TrustNav />
      <SocialLinks />
    </nav>
  );
}

export function HomeFooter() {
  const t = useTranslations("landing.footer");

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-3">
          <PixelKitLogo />
          <p className="text-sm text-muted-foreground">{t("tagline")}</p>
        </div>
        <FooterNav />
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-t border-border px-4 py-6 sm:px-6">
        <p className="text-xs text-muted-foreground">{t("copyright")}</p>
        <LocaleSwitcher />
      </div>
    </footer>
  );
}
