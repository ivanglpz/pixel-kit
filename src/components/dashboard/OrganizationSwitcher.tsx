import { InvitationsDialog } from "@/components/members/InvitationsDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useOrganizations } from "@/hooks/useOrganizations";
import { usePendingInvitations } from "@/hooks/usePendingInvitations";
import {
  buildMembersHref,
  buildOrganizationSettingsHref,
  buildOrganizationAssetsHref,
  buildOrganizationHref,
} from "@/utils/organizationRoutes";
import { findOrganization } from "@/utils/projectList";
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
import { CreateOrganizationDialog } from "./CreateOrganizationDialog";
import { useTranslations } from "next-intl";

interface OrganizationSwitcherProps {
  readonly activeOrganizationId: string | null;
}

export function OrganizationSwitcher({
  activeOrganizationId,
}: OrganizationSwitcherProps) {
  const t = useTranslations("dashboard.organizationSwitcher");
  const organizations = useOrganizations();
  const pendingInvitations = usePendingInvitations();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isInvitationsOpen, setIsInvitationsOpen] = useState(false);

  const organizationList = organizations.data ?? [];
  const activeOrganization = findOrganization(
    organizationList,
    activeOrganizationId,
  );
  const triggerName = activeOrganization?.name ?? t("organizations");
  const pendingCount =
    pendingInvitations.data === undefined ? 0 : pendingInvitations.data.length;

  const handleCreateSelect = () => setIsCreateOpen(true);
  const handleInvitationsSelect = () => setIsInvitationsOpen(true);

  if (organizations.isError) return null;

  if (organizations.isPending) {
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

  return (
    <>
      <DropdownMenu>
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
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel className="text-2xs text-subtle">
            {t("organizations")}
          </DropdownMenuLabel>
          <div className="max-h-72 overflow-y-auto">
            {organizationList.map((organization) => {
              const isActive = organization._id === activeOrganization?._id;
              return (
                <DropdownMenuItem key={organization._id} asChild>
                  <Link
                    href={buildOrganizationHref(organization._id)}
                    aria-current={isActive ? "page" : undefined}
                    className="justify-between text-xs"
                  >
                    <span className="truncate" title={organization.name}>
                      {organization.name}
                    </span>
                    {isActive && (
                      <Check aria-hidden="true" className="size-3.5" />
                    )}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </div>
          <DropdownMenuSeparator />
          {activeOrganization !== null && (
            <>
              <DropdownMenuItem asChild>
                <Link
                  href={buildMembersHref(activeOrganization._id)}
                  className="text-xs"
                >
                  <Users aria-hidden="true" />
                  {t("members")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="text-xs">
                <Link
                  href={buildOrganizationAssetsHref(
                    activeOrganization._id,
                    null,
                    null,
                  )}
                >
                  <Images aria-hidden="true" />
                  {t("assets")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="text-xs">
                <Link
                  href={buildOrganizationSettingsHref(activeOrganization._id)}
                >
                  <Settings aria-hidden="true" />
                  {t("settings")}
                </Link>
              </DropdownMenuItem>
            </>
          )}
          {pendingCount > 0 && (
            <DropdownMenuItem
              className="text-xs"
              aria-label={t("invitationsLabel", { count: pendingCount })}
              onSelect={handleInvitationsSelect}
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
          )}
          <DropdownMenuItem className="text-xs" onSelect={handleCreateSelect}>
            <Plus aria-hidden="true" />
            {t("createOrganization")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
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
