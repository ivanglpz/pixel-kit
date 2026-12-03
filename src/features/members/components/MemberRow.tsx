import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { useUpdateMemberRole } from "@/features/members/hooks/useMemberMutations";
import type { OrganizationMember } from "@/domain/members";
import type { AssignableRole } from "@/domain/organization-permissions";
import { readAssignableRole } from "@/domain/organization-permissions";
import { MoreHorizontal } from "lucide-react";
import { MemberAvatar } from "./MemberAvatar";
import { RoleMenu } from "./RoleMenu";
import { useTranslations } from "next-intl";

export const MEMBER_ROW_CLASS =
  "grid h-14 grid-cols-[1fr_auto] items-center gap-3 border-b border-edge px-3 hover:bg-field-hover md:grid-cols-[1fr_minmax(0,14rem)_auto]";

interface MemberRowProps {
  readonly organizationId: string;
  readonly member: OrganizationMember;
  readonly isCurrentUser: boolean;
  readonly isEditable: boolean;
  readonly onRemove: (member: OrganizationMember) => void;
}

interface MemberIdentityProps {
  readonly member: OrganizationMember;
  readonly isCurrentUser: boolean;
}

function MemberIdentity({ member, isCurrentUser }: MemberIdentityProps) {
  const t = useTranslations("members.row");
  return (
    <div className="flex min-w-0 items-center gap-3">
      <MemberAvatar fullName={member.fullName} photoUrl={member.photoUrl} />
      <div className="flex min-w-0 flex-col">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="truncate text-xs font-medium"
            title={member.fullName}
          >
            {member.fullName}
          </span>
          {isCurrentUser && (
            <span className="shrink-0 rounded-full bg-field px-1.5 text-2xs">
              {t("you")}
            </span>
          )}
        </div>
        <span
          className="truncate text-2xs text-subtle md:hidden"
          title={member.email}
        >
          {member.email}
        </span>
      </div>
    </div>
  );
}

interface MemberMoreMenuProps {
  readonly memberName: string;
  readonly onRemove: () => void;
}

function MemberMoreMenu({ memberName, onRemove }: MemberMoreMenuProps) {
  const t = useTranslations("members.row");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton aria-label={t("moreActions", { name: memberName })}>
          <MoreHorizontal aria-hidden="true" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem
          className="text-xs text-destructive focus:text-destructive"
          onSelect={onRemove}
        >
          {t("remove")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface MemberActionsProps {
  readonly member: OrganizationMember;
  readonly displayedRole: AssignableRole | null;
  readonly isEditable: boolean;
  readonly isPending: boolean;
  readonly onRoleChange: (role: AssignableRole) => void;
  readonly onRemove: () => void;
}

function MemberActions({
  member,
  displayedRole,
  isEditable,
  isPending,
  onRoleChange,
  onRemove,
}: MemberActionsProps) {
  const t = useTranslations("members.row");
  const tRoles = useTranslations("members.roles");
  return (
    <div className="flex items-center justify-end gap-1">
      {isEditable && displayedRole !== null ? (
        <RoleMenu
          value={displayedRole}
          ariaLabel={t("roleFor", {
            name: member.fullName,
            role: tRoles(displayedRole),
          })}
          isPending={isPending}
          isFullWidth={false}
          onValueChange={onRoleChange}
        />
      ) : (
        <span className="text-xs text-subtle">{tRoles(member.role)}</span>
      )}
      {isEditable && (
        <MemberMoreMenu memberName={member.fullName} onRemove={onRemove} />
      )}
    </div>
  );
}

export function MemberRow({
  organizationId,
  member,
  isCurrentUser,
  isEditable,
  onRemove,
}: MemberRowProps) {
  const updateRole = useUpdateMemberRole(organizationId);

  const assignableRole = readAssignableRole(member.role);
  const displayedRole = updateRole.isPending
    ? updateRole.variables.role
    : assignableRole;

  const handleRoleChange = (role: AssignableRole) =>
    updateRole.mutate({ memberId: member.userId, role });
  const handleRemoveSelect = () => onRemove(member);

  return (
    <li className={MEMBER_ROW_CLASS}>
      <MemberIdentity member={member} isCurrentUser={isCurrentUser} />
      <span
        className="hidden truncate text-2xs text-subtle md:block"
        title={member.email}
      >
        {member.email}
      </span>
      <MemberActions
        member={member}
        displayedRole={displayedRole}
        isEditable={isEditable}
        isPending={updateRole.isPending}
        onRoleChange={handleRoleChange}
        onRemove={handleRemoveSelect}
      />
    </li>
  );
}
