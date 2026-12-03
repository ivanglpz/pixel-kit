import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { AssignableRole } from "@/domain/organization-permissions";
import {
  ASSIGNABLE_ROLES,
  readAssignableRole,
} from "@/domain/organization-permissions";
import { ChevronDown, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface RoleMenuProps {
  readonly value: AssignableRole;
  readonly ariaLabel: string;
  readonly isPending: boolean;
  readonly isFullWidth: boolean;
  readonly onValueChange: (role: AssignableRole) => void;
}

interface RoleTriggerLabelProps {
  readonly value: AssignableRole;
  readonly isPending: boolean;
}

function RoleTriggerLabel({ value, isPending }: RoleTriggerLabelProps) {
  const t = useTranslations("members");
  return (
    <>
      {t(`roles.${value}`)}
      {isPending ? (
        <Loader2
          aria-hidden="true"
          className="size-3.5 animate-spin motion-reduce:animate-none"
        />
      ) : (
        <ChevronDown aria-hidden="true" className="size-3.5" />
      )}
    </>
  );
}

interface RoleOptionsProps {
  readonly value: AssignableRole;
  readonly onValueChange: (role: AssignableRole) => void;
}

function RoleOptions({ value, onValueChange }: RoleOptionsProps) {
  const t = useTranslations("members");

  const handleValueChange = (next: string) => {
    const role = readAssignableRole(next);
    if (role === null || role === value) return;
    onValueChange(role);
  };

  return (
    <DropdownMenuRadioGroup value={value} onValueChange={handleValueChange}>
      {ASSIGNABLE_ROLES.map((role) => (
        <DropdownMenuRadioItem key={role} value={role} className="items-start">
          <span className="flex flex-col gap-0.5">
            <span className="text-xs">{t(`roles.${role}`)}</span>
            <span className="text-2xs text-subtle">
              {t(`roleDescriptions.${role}`)}
            </span>
          </span>
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}

export function RoleMenu({
  value,
  ariaLabel,
  isPending,
  isFullWidth,
  onValueChange,
}: RoleMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={ariaLabel}
          aria-busy={isPending}
          disabled={isPending}
          className={cn(
            "gap-1 text-xs",
            isFullWidth && "w-full justify-between",
          )}
        >
          <RoleTriggerLabel value={value} isPending={isPending} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className={cn(
          "w-64",
          isFullWidth && "w-(--radix-dropdown-menu-trigger-width)",
        )}
      >
        <RoleOptions value={value} onValueChange={onValueChange} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
