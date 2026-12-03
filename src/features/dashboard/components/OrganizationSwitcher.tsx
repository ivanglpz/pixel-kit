import { buildOrganizationAssetsHref } from "@/features/assets";
import { InvitationsDialog, usePendingInvitations } from "@/features/members";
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
import {
  buildMembersHref,
  buildOrganizationSettingsHref,
  buildOrganizationHref,
} from "@/config/routes";
import { findOrganization } from "@/domain/project-list";
import {
  Check,
  ChevronDown,
  Images,
  Mail,
  Plus,
  Settings,
  Users,
} from "lucide-react";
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

function ActiveOrganizationLinks({
  organizationId,
}: {
  readonly organizationId: string;
}) {
  const t = useTranslations("dashboard.organizationSwitcher");
  return (
    <>
      <DropdownMenuItem asChild>
        <Link href={buildMembersHref(organizationId)} className="text-xs">
          <Users aria-hidden="true" />
          {t("members")}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild className="text-xs">
        <Link href={buildOrganizationAssetsHref(organizationId, null, null)}>
          <Images aria-hidden="true" />
          {t("assets")}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild className="text-xs">
        <Link href={buildOrganizationSettingsHref(organizationId)}>
          <Settings aria-hidden="true" />
          {t("settings")}
        </Link>
      </DropdownMenuItem>
    </>
  );
}

function InvitationsMenuItem({
  pendingCount,
  onSelect,
}: {
  readonly pendingCount: number;
  readonly onSelect: () => void;
}) {
  const t = useTranslations("dashboard.organizationSwitcher");
  return (
    <DropdownMenuItem
      className="text-xs"
      aria-label={t("invitationsLabel", { count: pendingCount })}
      onSelect={onSelect}
    >
      <Mail aria-hidden="true" />
      {t("invitations")}
      <span
        aria-hidden="true"
        className="ml-auto rounded-full bg-brand px-1.5 text-2xs text-on-brand"
      >
        {pendingCount}
      </span>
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
  readonly pendingCount: number;
  readonly onInvitations: () => void;
  readonly onCreate: () => void;
}

function OrganizationMenu({
  organizationList,
  activeOrganization,
  pendingCount,
  onInvitations,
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
        {activeOrganization !== null && (
          <ActiveOrganizationLinks organizationId={activeOrganization._id} />
        )}
        {pendingCount > 0 && (
          <InvitationsMenuItem
            pendingCount={pendingCount}
            onSelect={onInvitations}
          />
        )}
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
  const pendingInvitations = usePendingInvitations();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isInvitationsOpen, setIsInvitationsOpen] = useState(false);

  const activeOrganization = findOrganization(
    organizationList,
    activeOrganizationId,
  );
  const pendingCount =
    pendingInvitations.data === undefined ? 0 : pendingInvitations.data.length;

  const handleCreateSelect = () => setIsCreateOpen(true);
  const handleInvitationsSelect = () => setIsInvitationsOpen(true);

  return (
    <>
      <OrganizationMenu
        organizationList={organizationList}
        activeOrganization={activeOrganization}
        pendingCount={pendingCount}
        onInvitations={handleInvitationsSelect}
        onCreate={handleCreateSelect}
      />
      <CreateOrganizationDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />
      <InvitationsDialog
        open={isInvitationsOpen}
        onOpenChange={setIsInvitationsOpen}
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
