import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CreateOrganizationDialog,
  useOrganizations,
} from "@/features/organizations";
import { buildOrganizationHref } from "@/config/routes";
import { findOrganization } from "@/domain/project-list";
import { Check, ChevronDown, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";

interface OrganizationSwitcherProps {
  readonly activeOrganizationId: string | null;
}

function OrganizationSwitcherLoading() {
  const t = useTranslations("dashboard.organizationSwitcher");
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled
      aria-label={t("loading")}
      className="max-w-48 gap-1 text-xs"
    >
      <span className="h-3 w-24 animate-pulse rounded-sm bg-field motion-reduce:animate-none" />
      <ChevronDown aria-hidden="true" className="size-3.5" />
    </Button>
  );
}

function OrganizationSwitcherTrigger({
  triggerName,
}: {
  readonly triggerName: string;
}) {
  const t = useTranslations("dashboard.organizationSwitcher");
  return (
    <DropdownMenuTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={t("switch", { name: triggerName })}
        className="max-w-48 gap-1 text-xs"
      >
        <span className="truncate" title={triggerName}>
          {triggerName}
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </Button>
    </DropdownMenuTrigger>
  );
}

function OrganizationListItem({
  organizationId,
  name,
  isActive,
}: {
  readonly organizationId: string;
  readonly name: string;
  readonly isActive: boolean;
}) {
  return (
    <DropdownMenuItem asChild>
      <Link
        href={buildOrganizationHref(organizationId)}
        aria-current={isActive ? "page" : undefined}
        className="justify-between text-xs"
      >
        <span className="truncate" title={name}>
          {name}
        </span>
        {isActive && <Check aria-hidden="true" className="size-3.5" />}
      </Link>
    </DropdownMenuItem>
  );
}

type SwitcherOrganization = NonNullable<
  ReturnType<typeof useOrganizations>["data"]
>[number];

function OrganizationList({
  organizationList,
  activeId,
}: {
  readonly organizationList: readonly SwitcherOrganization[];
  readonly activeId: string | null;
}) {
  return (
    <div className="max-h-72 overflow-y-auto">
      {organizationList.map((organization) => (
        <OrganizationListItem
          key={organization._id}
          organizationId={organization._id}
          name={organization.name}
          isActive={organization._id === activeId}
        />
      ))}
    </div>
  );
}

interface OrganizationMenuProps {
  readonly organizationList: readonly SwitcherOrganization[];
  readonly activeOrganization: SwitcherOrganization | null;
  readonly onCreate: () => void;
}

function OrganizationMenu({
  organizationList,
  activeOrganization,
  onCreate,
}: OrganizationMenuProps) {
  const t = useTranslations("dashboard.organizationSwitcher");
  const triggerName = activeOrganization?.name ?? t("organizations");

  return (
    <DropdownMenu>
      <OrganizationSwitcherTrigger triggerName={triggerName} />
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-2xs text-subtle">
          {t("organizations")}
        </DropdownMenuLabel>
        <OrganizationList
          organizationList={organizationList}
          activeId={activeOrganization?._id ?? null}
        />
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-xs" onSelect={onCreate}>
          <Plus aria-hidden="true" />
          {t("createOrganization")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function OrganizationSwitcherReady({
  organizationList,
  activeOrganizationId,
}: {
  readonly organizationList: readonly SwitcherOrganization[];
  readonly activeOrganizationId: string | null;
}) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const activeOrganization = findOrganization(
    organizationList,
    activeOrganizationId,
  );

  const handleCreateSelect = () => setIsCreateOpen(true);

  return (
    <>
      <OrganizationMenu
        organizationList={organizationList}
        activeOrganization={activeOrganization}
        onCreate={handleCreateSelect}
      />
      <CreateOrganizationDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />
    </>
  );
}

export function OrganizationSwitcher({
  activeOrganizationId,
}: OrganizationSwitcherProps) {
  const organizations = useOrganizations();

  if (organizations.isError) return null;
  if (organizations.isPending) return <OrganizationSwitcherLoading />;

  return (
    <OrganizationSwitcherReady
      organizationList={organizations.data ?? []}
      activeOrganizationId={activeOrganizationId}
    />
  );
}
