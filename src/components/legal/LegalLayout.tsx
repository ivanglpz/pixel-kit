import { HomeFooter } from "@/components/home/HomeFooter";
import { ThemeToggle } from "@/components/home/ThemeToggle";
import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Seo } from "@/components/seo";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

type LegalLayoutProps = {
  readonly title: string;
  readonly seoTitle: string;
  readonly seoDescription: string;
  readonly path: "/privacy" | "/terms";
  readonly intro: string;
  readonly children: ReactNode;
};

export function LegalLayout({
  title,
  seoTitle,
  seoDescription,
  path,
  intro,
  children,
}: LegalLayoutProps) {
  const t = useTranslations("legal");
  const tCommon = useTranslations("common");

  return (
    <div className="min-h-dvh shrink-0 bg-background text-foreground select-text">
      <Seo
        title={seoTitle}
        description={seoDescription}
        path={path}
        image={null}
        type="website"
        noindex={false}
        keywords={null}
        modifiedTime={null}
        structuredData={null}
      />
      <header className="border-b border-border/70">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            aria-label={tCommon("homeLink")}
            className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <PixelKitLogo />
          </Link>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-12 sm:px-6"
      >
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{t("updated")}</p>
          <p className="text-base leading-relaxed text-muted-foreground">
            {intro}
          </p>
        </div>
        {children}
      </main>
      <HomeFooter />
    </div>
  );
}
