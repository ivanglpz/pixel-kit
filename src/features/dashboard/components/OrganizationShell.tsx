import {
  buildMembersHref,
  buildOrganizationAssetsPath,
  buildOrganizationHref,
  buildOrganizationSettingsHref,
} from "@/config/routes";
import { cn } from "@/lib/utils";
import {
  ORGANIZATION_SECTIONS,
  resolveOrganizationSection,
  type OrganizationSection,
} from "@/utils/organization-nav";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/router";
import type { ReactNode } from "react";
import { InvitationsInbox } from "./InvitationsInbox";
import { OrganizationSwitcher } from "./OrganizationSwitcher";

const SECTION_HREF: Readonly<
  Record<OrganizationSection, (organizationId: string) => Route>
> = {
  projects: buildOrganizationHref,
  members: buildMembersHref,
  assets: buildOrganizationAssetsPath,
  settings: buildOrganizationSettingsHref,
};

interface OrganizationNavProps {
  readonly organizationId: string;
}

function OrganizationNav({ organizationId }: OrganizationNavProps) {
  const t = useTranslations("organizationNav");
  const router = useRouter();
  const activeSection = resolveOrganizationSection(router.pathname);

  return (
    <nav aria-label={t("label")} className="border-b border-edge bg-bg">
      <ul className="mx-auto flex max-w-[1400px] overflow-x-auto px-4">
        {ORGANIZATION_SECTIONS.map((section) => (
          <li key={section} className="shrink-0">
            <Link
              href={SECTION_HREF[section](organizationId)}
              aria-current={section === activeSection ? "page" : undefined}
              className={cn(
                "relative inline-flex h-10 items-center px-2 text-xs font-medium text-subtle outline-none transition-colors duration-100 after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-text after:opacity-0 focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-inset motion-reduce:transition-none",
                section === activeSection
                  ? "text-text after:opacity-100"
                  : "hover:text-text/70",
              )}
            >
              {t(section)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function OrganizationHeader({ organizationId }: OrganizationNavProps) {
  return (
    <header className="bg-bg">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between px-2 pt-2">
        <OrganizationSwitcher activeOrganizationId={organizationId} />
        <InvitationsInbox />
      </div>
      <OrganizationNav organizationId={organizationId} />
    </header>
  );
}

interface OrganizationShellProps {
  readonly organizationId: string | null;
  readonly children: ReactNode;
}

export function OrganizationShell({
  organizationId,
  children,
}: OrganizationShellProps) {
  if (organizationId === null) return children;
  return (
    <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
      <OrganizationHeader organizationId={organizationId} />
      {children}
    </div>
  );
}
