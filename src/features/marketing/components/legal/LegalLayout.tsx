import { HomeFooter } from "@/features/marketing/components/home/HomeFooter";
import { PixelKitLogo } from "@/components/PixelKitLogo";
import { Seo } from "@/components/seo";
import type {
  CONNECT_AI_PATH,
  PRIVACY_PATH,
  SECURITY_CONTACT_PATH,
  SECURITY_PATH,
  TERMS_PATH,
} from "@/config/trust";
import { LEGAL_REVIEWED } from "@/features/marketing/utils/legal";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

type LegalLayoutProps = {
  readonly title: string;
  readonly seoTitle: string;
  readonly seoDescription: string;
  readonly path:
    | typeof PRIVACY_PATH
    | typeof TERMS_PATH
    | typeof SECURITY_PATH
    | typeof SECURITY_CONTACT_PATH
    | typeof CONNECT_AI_PATH;
  readonly isDraft: boolean;
  readonly intro: string;
  readonly children: ReactNode;
};

function LegalHeader() {
  const tCommon = useTranslations("common");

  return (
    <header className="border-b border-border/70">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={tCommon("homeLink")}
          className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <PixelKitLogo />
        </Link>
      </div>
    </header>
  );
}

function DraftNotice() {
  const t = useTranslations("legal");

  return (
    <p
      role="note"
      className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground"
    >
      {t("draftNotice")}
    </p>
  );
}

function LegalIntro({
  title,
  intro,
  isDraft,
}: Pick<LegalLayoutProps, "title" | "intro" | "isDraft">) {
  const t = useTranslations("legal");

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{t("updated")}</p>
      <p className="text-base leading-relaxed text-muted-foreground">{intro}</p>
      {isDraft && !LEGAL_REVIEWED && <DraftNotice />}
    </div>
  );
}

export function LegalLayout({
  title,
  seoTitle,
  seoDescription,
  path,
  intro,
  isDraft,
  children,
}: LegalLayoutProps) {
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
      <LegalHeader />
      <main
        id="main"
        className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-12 sm:px-6"
      >
        <LegalIntro title={title} intro={intro} isDraft={isDraft} />
        {children}
      </main>
      <HomeFooter showSocials={false} />
    </div>
  );
}
