import { OrganizationNotFoundState } from "@/components/dashboard/OrganizationNotFoundState";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useOrganizationInvitations } from "@/hooks/useOrganizationInvitations";
import { useOrganizationMembers } from "@/hooks/useOrganizationMembers";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useUser } from "@/hooks/useUser";
import type { OrganizationMember } from "@/utils/members";
import { filterInvitations, filterMembers } from "@/utils/members";
import type { MemberRef } from "@/utils/organizationPermissions";
import {
  canManageMembers,
  decideMemberRemoval,
} from "@/utils/organizationPermissions";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import { findOrganization } from "@/utils/projectList";
import { ChevronLeft, Search, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { InviteMemberDialog } from "./InviteMemberDialog";
import { MEMBER_ROW_CLASS, MemberRow } from "./MemberRow";
import { PendingInvitationRow } from "./PendingInvitationRow";
import { RemoveMemberDialog } from "./RemoveMemberDialog";
import { useTranslations } from "next-intl";

const SKELETON_KEYS = ["member-1", "member-2", "member-3", "member-4"];

interface MembersViewProps {
  readonly organizationId: string | null;
}

function MembersLoadingState() {
  const t = useTranslations("members");
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">{t("loading")}</span>
      {SKELETON_KEYS.map((key) => (
        <div
          key={key}
          aria-hidden="true"
          className={`${MEMBER_ROW_CLASS} animate-pulse motion-reduce:animate-none`}
        >
          <div className="flex items-center gap-3">
            <span className="size-8 rounded-full bg-field" />
            <span className="h-3 w-32 rounded-sm bg-field" />
          </div>
          <span className="hidden h-2.5 w-40 rounded-sm bg-field md:block" />
          <span className="h-6 w-16 rounded-md bg-field" />
        </div>
      ))}
    </div>
  );
}

function LoadErrorState({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}) {
  const t = useTranslations("members");
  return (
    <Alert
      variant="destructive"
      className="flex max-w-md items-center justify-between gap-3"
    >
      <span>{message}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs text-text"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </Alert>
  );
}

function toMemberRef(member: OrganizationMember): MemberRef {
  return { userId: member.userId, role: member.role };
}

export function MembersView({ organizationId }: MembersViewProps) {
  const t = useTranslations("members");
  const router = useRouter();

  const organizations = useOrganizations();
  const user = useUser();

  const [query, setQuery] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] =
    useState<OrganizationMember | null>(null);
  const [now] = useState(() => new Date());

  const members = useOrganizationMembers(
    findOrganization(organizations.data ?? [], organizationId)?._id ?? null,
  );
  const invitations = useOrganizationInvitations(
    findOrganization(organizations.data ?? [], organizationId)?._id ?? null,
  );

  const organization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );

  const isOrganizationMissing =
    router.isReady && organizations.isSuccess && organization === null;
  const isOrganizationLoading = !router.isReady || organizations.isPending;
  const currentUserId = user.data === undefined ? null : user.data.userId;
  const canManage =
    organization !== null && canManageMembers(organization.role);
  const memberList = members.data ?? [];
  const invitationList = invitations.data ?? [];
  const visibleMembers = filterMembers(memberList, query);
  const visibleInvitations = filterInvitations(invitationList, query);
  const hasQuery = query.trim() !== "";
  const hasNoResults =
    hasQuery &&
    members.isSuccess &&
    visibleMembers.length === 0 &&
    visibleInvitations.length === 0;
  const isOnlyMember =
    canManage && !hasQuery && members.isSuccess && memberList.length === 1;

  const isEditable = (member: OrganizationMember) =>
    organization !== null &&
    currentUserId !== null &&
    decideMemberRemoval(
      { userId: currentUserId, role: organization.role },
      toMemberRef(member),
    ).kind === "allowed";

  const handleQueryChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    setQuery(event.target.value);
  const handleClearSearch = () => setQuery("");
  const handleOpenInvite = () => setIsInviteOpen(true);
  const handleCloseRemove = () => setMemberToRemove(null);
  const handleRetryMembers = () => void members.refetch();
  const handleRetryInvitations = () => void invitations.refetch();
  const handleRetryOrganizations = () => void organizations.refetch();

  return (
    <TooltipProvider>
      <div className="min-h-0 overflow-y-auto bg-bg">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
          {isOrganizationLoading && <MembersLoadingState />}
          {organizations.isError && (
            <LoadErrorState
              message={t("organizationsError")}
              onRetry={handleRetryOrganizations}
            />
          )}
          {isOrganizationMissing && <OrganizationNotFoundState />}
          {organization !== null && (
            <div className="flex w-full max-w-3xl flex-col gap-6">
              <div className="sticky top-0 z-10 flex flex-col gap-4 bg-bg pt-6 pb-2">
                <div className="flex flex-col items-start gap-1">
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="-ml-2 gap-1 text-xs"
                  >
                    <Link href={buildOrganizationHref(organization._id)}>
                      <ChevronLeft aria-hidden="true" />
                      {t("projects")}
                    </Link>
                  </Button>
                  <p
                    className="max-w-full truncate text-xs text-subtle"
                    title={organization.name}
                  >
                    {organization.name}
                  </p>
                  <h1 className="text-base font-semibold">{t("title")}</h1>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-full max-w-xs min-[520px]:flex-1">
                    <Search
                      aria-hidden="true"
                      className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-faint"
                    />
                    <Input
                      type="text"
                      aria-label={t("search")}
                      placeholder={t("searchPlaceholder")}
                      value={query}
                      onChange={handleQueryChange}
                      className="h-8 pr-8 pl-8 text-xs md:text-xs"
                    />
                    {query !== "" && (
                      <IconButton
                        aria-label={t("clearSearch")}
                        size="icon-xs"
                        className="absolute top-1/2 right-1 -translate-y-1/2"
                        onClick={handleClearSearch}
                      >
                        <X aria-hidden="true" />
                      </IconButton>
                    )}
                  </div>
                  {canManage && (
                    <Button
                      type="button"
                      size="sm"
                      className="ml-auto bg-brand text-xs text-on-brand hover:bg-brand/90"
                      onClick={handleOpenInvite}
                    >
                      <UserPlus aria-hidden="true" />
                      {t("inviteMembers")}
                    </Button>
                  )}
                </div>
              </div>
              {members.isPending && <MembersLoadingState />}
              {members.isError && (
                <LoadErrorState
                  message={t("loadError")}
                  onRetry={handleRetryMembers}
                />
              )}
              {hasNoResults && (
                <div className="flex flex-col items-center gap-2 py-16 text-center">
                  <p className="text-xs text-subtle">
                    {t("noMatch", { query: query.trim() })}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={handleClearSearch}
                  >
                    {t("clearSearch")}
                  </Button>
                </div>
              )}
              {members.isSuccess && visibleMembers.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-semibold">
                    {t("membersCount", { count: visibleMembers.length })}
                  </h2>
                  <ul className="flex flex-col">
                    {visibleMembers.map((member) => (
                      <MemberRow
                        key={member.userId}
                        organizationId={organization._id}
                        member={member}
                        isCurrentUser={member.userId === currentUserId}
                        isEditable={isEditable(member)}
                        onRemove={setMemberToRemove}
                      />
                    ))}
                  </ul>
                  {isOnlyMember && (
                    <div className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <p className="text-xs text-subtle">
                        {t("inviteHint")}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                        onClick={handleOpenInvite}
                      >
                        {t("inviteMembers")}
                      </Button>
                    </div>
                  )}
                </section>
              )}
              {invitations.isError && (
                <LoadErrorState
                  message={t("invitationsError")}
                  onRetry={handleRetryInvitations}
                />
              )}
              {visibleInvitations.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-semibold">
                    {t("pendingCount", { count: visibleInvitations.length })}
                  </h2>
                  <ul className="flex flex-col">
                    {visibleInvitations.map((invitation) => (
                      <PendingInvitationRow
                        key={invitation._id}
                        organizationId={organization._id}
                        invitation={invitation}
                        canCancel={canManage}
                        now={now}
                      />
                    ))}
                  </ul>
                </section>
              )}
              {canManage && (
                <InviteMemberDialog
                  open={isInviteOpen}
                  organizationId={organization._id}
                  onOpenChange={setIsInviteOpen}
                />
              )}
              <RemoveMemberDialog
                organizationId={organization._id}
                organizationName={organization.name}
                member={memberToRemove}
                onClose={handleCloseRemove}
              />
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
