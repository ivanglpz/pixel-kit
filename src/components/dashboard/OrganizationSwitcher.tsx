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
import {
  buildOrganizationAssetsHref,
  buildOrganizationHref,
} from "@/utils/organizationRoutes";
import { findOrganization } from "@/utils/projectList";
import { Check, ChevronDown, Images, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CreateOrganizationDialog } from "./CreateOrganizationDialog";

interface OrganizationSwitcherProps {
  readonly activeOrganizationId: string | null;
}

export function OrganizationSwitcher({
  activeOrganizationId,
}: OrganizationSwitcherProps) {
  const organizations = useOrganizations();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const organizationList = organizations.data ?? [];
  const activeOrganization = findOrganization(
    organizationList,
    activeOrganizationId,
  );
  const triggerName = activeOrganization?.name ?? "Organizations";

  const handleCreateSelect = () => setIsCreateOpen(true);

  if (organizations.isError) return null;

  if (organizations.isPending) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled
        aria-label="Loading organizations"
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
            aria-label={`Switch organization, current: ${triggerName}`}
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
            Organizations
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
            <DropdownMenuItem asChild className="text-xs">
              <Link
                href={buildOrganizationAssetsHref(
                  activeOrganization._id,
                  null,
                  null,
                )}
              >
                <Images aria-hidden="true" />
                Assets
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="text-xs" onSelect={handleCreateSelect}>
            <Plus aria-hidden="true" />
            Create organization
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CreateOrganizationDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
      />
    </>
  );
}
