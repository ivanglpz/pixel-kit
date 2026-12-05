import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Github, Twitter } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { AUTHOR_GITHUB_URL, AUTHOR_X_URL } from "@/config/links";
import { TUTORIALS_PATH } from "@/config/tutorials";
import { MCP_LANDING_PATH } from "@/domain/access-tokens";
import {
  CONNECT_AI_PATH,
  LOGIN_PATH,
  PRIVACY_PATH,
  SECURITY_PATH,
  TERMS_PATH,
} from "@/config/trust";

const LINK_CLASS =
  "rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

const SOCIAL_CLASS =
  "flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50";

function SocialLinks() {
  return (
    <div className="flex gap-2">
      <a
        href={AUTHOR_GITHUB_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub"
        className={SOCIAL_CLASS}
      >
        <Github className="size-4" />
      </a>
      <a
        href={AUTHOR_X_URL}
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

type FooterGroupKey = "product" | "resources" | "legal";

interface FooterLink {
  href: string;
  id:
    | "showcase"
    | "features"
    | "mcp"
    | "docs"
    | "login"
    | "connect"
    | "security"
    | "privacy"
    | "terms";
}

const FOOTER_GROUPS = [
  {
    key: "product",
    links: [
      { href: "/#showcase", id: "showcase" },
      { href: "/#features", id: "features" },
      { href: MCP_LANDING_PATH, id: "mcp" },
      { href: LOGIN_PATH, id: "login" },
    ],
  },
  {
    key: "resources",
    links: [
      { href: TUTORIALS_PATH, id: "docs" },
      { href: CONNECT_AI_PATH, id: "connect" },
      { href: SECURITY_PATH, id: "security" },
    ],
  },
  {
    key: "legal",
    links: [
      { href: PRIVACY_PATH, id: "privacy" },
      { href: TERMS_PATH, id: "terms" },
    ],
  },
] as const satisfies readonly {
  key: FooterGroupKey;
  links: readonly FooterLink[];
}[];

function FooterLinkLabel({ id }: Readonly<{ id: FooterLink["id"] }>) {
  const t = useTranslations("landing.footer");
  const tHeader = useTranslations("landing.header");
  const tCommon = useTranslations("common");

  if (id === "showcase") return tHeader("showcase");
  if (id === "features") return tHeader("features");
  if (id === "mcp") return tHeader("mcp");
  if (id === "docs") return tHeader("docs");
  if (id === "login") return tCommon("login");
  return t(id);
}

function FooterNav() {
  const t = useTranslations("landing.footer");

  return (
    <nav
      aria-label={t("nav")}
      className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 md:gap-x-16"
    >
      {FOOTER_GROUPS.map((group) => (
        <div key={group.key} className="flex flex-col gap-4">
          <h2 className="text-xs font-medium uppercase tracking-wider text-foreground">
            {t(group.key)}
          </h2>
          <ul className="flex flex-col gap-3">
            {group.links.map((link) => (
              <li key={link.id}>
                <Link href={link.href} className={LINK_CLASS}>
                  <FooterLinkLabel id={link.id} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

interface HomeFooterProps {
  readonly showSocials?: boolean;
}

export function HomeFooter({ showSocials = true }: HomeFooterProps) {
  const t = useTranslations("landing.footer");

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-16 sm:px-6 md:flex-row md:justify-between md:gap-16">
        <div className="flex max-w-xs flex-col gap-6">
          <div className="flex flex-col gap-4">
            <PixelKitLogo />
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("tagline")}
            </p>
          </div>
          {showSocials && <SocialLinks />}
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
