import {
  OrganizationNotFoundState,
  useOrganizations,
} from "@/features/organizations";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useOrganizationInvitations } from "@/features/members/hooks/useOrganizationInvitations";
import { useOrganizationMembers } from "@/features/members/hooks/useOrganizationMembers";
import { useUser } from "@/features/account";
import type { OrganizationInvitation } from "@/domain/invitations";
import type { OrganizationMember } from "@/domain/members";
import type { OrganizationSummary } from "@/domain/organizations";
import { filterInvitations, filterMembers } from "@/domain/members";
import type { MemberRef } from "@/domain/organization-permissions";
import {
  canManageMembers,
  decideMemberRemoval,
} from "@/domain/organization-permissions";
import { buildOrganizationHref } from "@/config/routes";
import { findOrganization } from "@/domain/project-list";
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

function resolveOrganizationId(
  organizations: readonly OrganizationSummary[],
  organizationId: string | null,
): string | null {
  const organization = findOrganization(organizations, organizationId);
  return organization === null ? null : organization._id;
}

interface MembersViewInput {
  readonly isRouterReady: boolean;
  readonly isOrganizationsSuccess: boolean;
  readonly isOrganizationsPending: boolean;
  readonly isMembersSuccess: boolean;
  readonly currentUserId: string | null;
  readonly organization: OrganizationSummary | null;
  readonly members: readonly OrganizationMember[];
  readonly invitations: readonly OrganizationInvitation[];
  readonly query: string;
}

interface MembersDerived {
  readonly isOrganizationMissing: boolean;
  readonly isOrganizationLoading: boolean;
  readonly currentUserId: string | null;
  readonly canManage: boolean;
  readonly visibleMembers: readonly OrganizationMember[];
  readonly visibleInvitations: readonly OrganizationInvitation[];
  readonly hasNoResults: boolean;
  readonly isOnlyMember: boolean;
}

function isEmptySearch(
  hasQuery: boolean,
  isMembersSuccess: boolean,
  visibleMembers: readonly OrganizationMember[],
  visibleInvitations: readonly OrganizationInvitation[],
): boolean {
  return (
    hasQuery &&
    isMembersSuccess &&
    visibleMembers.length === 0 &&
    visibleInvitations.length === 0
  );
}

function isOrganizationMissing(input: MembersViewInput): boolean {
  return (
    input.isRouterReady &&
    input.isOrganizationsSuccess &&
    input.organization === null
  );
}

function deriveMembersView(input: MembersViewInput): MembersDerived {
  const { organization, query, isMembersSuccess } = input;
  const canManage =
    organization !== null && canManageMembers(organization.role);
  const visibleMembers = filterMembers(input.members, query);
  const visibleInvitations = filterInvitations(input.invitations, query);
  const hasQuery = query.trim() !== "";

  return {
    isOrganizationMissing: isOrganizationMissing(input),
    isOrganizationLoading: !input.isRouterReady || input.isOrganizationsPending,
    currentUserId: input.currentUserId,
    canManage,
    visibleMembers,
    visibleInvitations,
    hasNoResults: isEmptySearch(
      hasQuery,
      isMembersSuccess,
      visibleMembers,
      visibleInvitations,
    ),
    isOnlyMember:
      canManage && !hasQuery && isMembersSuccess && input.members.length === 1,
  };
}

function useMembersData(organizationId: string | null, query: string) {
  const router = useRouter();
  const organizations = useOrganizations();
  const user = useUser();
  const members = useOrganizationMembers(
    resolveOrganizationId(organizations.data ?? [], organizationId),
  );
  const invitations = useOrganizationInvitations(
    resolveOrganizationId(organizations.data ?? [], organizationId),
  );

  const organization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );
  const derived = deriveMembersView({
    isRouterReady: router.isReady,
    isOrganizationsSuccess: organizations.isSuccess,
    isOrganizationsPending: organizations.isPending,
    isMembersSuccess: members.isSuccess,
    currentUserId: user.data === undefined ? null : user.data.userId,
    organization,
    members: members.data ?? [],
    invitations: invitations.data ?? [],
    query,
  });

  return { organizations, organization, members, invitations, derived };
}

type MembersOrganization = OrganizationSummary;

interface MembersUi {
  readonly query: string;
  readonly isInviteOpen: boolean;
  readonly memberToRemove: OrganizationMember | null;
  readonly now: Date;
  readonly setIsInviteOpen: (isOpen: boolean) => void;
  readonly setMemberToRemove: (member: OrganizationMember | null) => void;
  readonly handleQueryChange: (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => void;
  readonly handleClearSearch: () => void;
  readonly handleOpenInvite: () => void;
  readonly handleCloseRemove: () => void;
}

function useMembersUi(): MembersUi {
  const [query, setQuery] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] =
    useState<OrganizationMember | null>(null);
  const [now] = useState(() => new Date());

  const handleQueryChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    setQuery(event.target.value);
  const handleClearSearch = () => setQuery("");
  const handleOpenInvite = () => setIsInviteOpen(true);
  const handleCloseRemove = () => setMemberToRemove(null);

  return {
    query,
    isInviteOpen,
    setIsInviteOpen,
    memberToRemove,
    setMemberToRemove,
    now,
    handleQueryChange,
    handleClearSearch,
    handleOpenInvite,
    handleCloseRemove,
  };
}

function canEditMember(
  organization: MembersOrganization,
  currentUserId: string | null,
  member: OrganizationMember,
): boolean {
  return (
    currentUserId !== null &&
    decideMemberRemoval(
      { userId: currentUserId, role: organization.role },
      toMemberRef(member),
    ).kind === "allowed"
  );
}

function OrganizationTitle({
  organization,
}: {
  readonly organization: MembersOrganization;
}) {
  const t = useTranslations("members");
  return (
    <div className="flex flex-col items-start gap-1">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1 text-xs">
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
  );
}

interface MembersSearchProps {
  readonly query: string;
  readonly onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  readonly onClear: () => void;
}

function MembersSearch({ query, onChange, onClear }: MembersSearchProps) {
  const t = useTranslations("members");
  return (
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
        onChange={onChange}
        className="h-8 pr-8 pl-8 text-xs md:text-xs"
      />
      {query !== "" && (
        <IconButton
          aria-label={t("clearSearch")}
          size="icon-xs"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          onClick={onClear}
        >
          <X aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

interface MembersHeaderProps {
  readonly organization: MembersOrganization;
  readonly canManage: boolean;
  readonly query: string;
  readonly onQueryChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  readonly onClearSearch: () => void;
  readonly onInvite: () => void;
}

function MembersHeader({
  organization,
  canManage,
  query,
  onQueryChange,
  onClearSearch,
  onInvite,
}: MembersHeaderProps) {
  const t = useTranslations("members");
  return (
    <div className="sticky top-0 z-10 flex flex-col gap-4 bg-bg pt-6 pb-2">
      <OrganizationTitle organization={organization} />
      <div className="flex flex-wrap items-center gap-3">
        <MembersSearch
          query={query}
          onChange={onQueryChange}
          onClear={onClearSearch}
        />
        {canManage && (
          <Button
            type="button"
            size="sm"
            className="ml-auto bg-brand text-xs text-on-brand hover:bg-brand/90"
            onClick={onInvite}
          >
            <UserPlus aria-hidden="true" />
            {t("inviteMembers")}
          </Button>
        )}
      </div>
    </div>
  );
}

interface MembersNoResultsProps {
  readonly query: string;
  readonly onClear: () => void;
}

function MembersNoResults({ query, onClear }: MembersNoResultsProps) {
  const t = useTranslations("members");
  return (
    <div className="flex flex-col items-center gap-2 py-16 text-center">
      <p className="text-xs text-subtle">
        {t("noMatch", { query: query.trim() })}
      </p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        onClick={onClear}
      >
        {t("clearSearch")}
      </Button>
    </div>
  );
}

function InviteHint({ onInvite }: { readonly onInvite: () => void }) {
  const t = useTranslations("members");
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-2">
      <p className="text-xs text-subtle">{t("inviteHint")}</p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        onClick={onInvite}
      >
        {t("inviteMembers")}
      </Button>
    </div>
  );
}

interface MembersListProps {
  readonly organization: MembersOrganization;
  readonly members: readonly OrganizationMember[];
  readonly currentUserId: string | null;
  readonly isOnlyMember: boolean;
  readonly onRemove: (member: OrganizationMember) => void;
  readonly onInvite: () => void;
}

function MembersList({
  organization,
  members,
  currentUserId,
  isOnlyMember,
  onRemove,
  onInvite,
}: MembersListProps) {
  const t = useTranslations("members");
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xs font-semibold">
        {t("membersCount", { count: members.length })}
      </h2>
      <ul className="flex flex-col">
        {members.map((member) => (
          <MemberRow
            key={member.userId}
            organizationId={organization._id}
            member={member}
            isCurrentUser={member.userId === currentUserId}
            isEditable={canEditMember(organization, currentUserId, member)}
            onRemove={onRemove}
          />
        ))}
      </ul>
      {isOnlyMember && <InviteHint onInvite={onInvite} />}
    </section>
  );
}

interface QueryStatus {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly isSuccess: boolean;
  readonly onRetry: () => void;
}

interface MembersSectionsProps {
  readonly organization: MembersOrganization;
  readonly status: QueryStatus;
  readonly derived: MembersDerived;
  readonly ui: MembersUi;
}

function MembersSections({
  organization,
  status,
  derived,
  ui,
}: MembersSectionsProps) {
  const t = useTranslations("members");
  return (
    <>
      {status.isPending && <MembersLoadingState />}
      {status.isError && (
        <LoadErrorState message={t("loadError")} onRetry={status.onRetry} />
      )}
      {derived.hasNoResults && (
        <MembersNoResults query={ui.query} onClear={ui.handleClearSearch} />
      )}
      {status.isSuccess && derived.visibleMembers.length > 0 && (
        <MembersList
          organization={organization}
          members={derived.visibleMembers}
          currentUserId={derived.currentUserId}
          isOnlyMember={derived.isOnlyMember}
          onRemove={ui.setMemberToRemove}
          onInvite={ui.handleOpenInvite}
        />
      )}
    </>
  );
}

interface InvitationsSectionsProps {
  readonly organizationId: string;
  readonly invitations: readonly OrganizationInvitation[];
  readonly isError: boolean;
  readonly canCancel: boolean;
  readonly now: Date;
  readonly onRetry: () => void;
}

function InvitationsSections({
  organizationId,
  invitations,
  isError,
  canCancel,
  now,
  onRetry,
}: InvitationsSectionsProps) {
  const t = useTranslations("members");
  return (
    <>
      {isError && (
        <LoadErrorState message={t("invitationsError")} onRetry={onRetry} />
      )}
      {invitations.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold">
            {t("pendingCount", { count: invitations.length })}
          </h2>
          <ul className="flex flex-col">
            {invitations.map((invitation) => (
              <PendingInvitationRow
                key={invitation._id}
                organizationId={organizationId}
                invitation={invitation}
                canCancel={canCancel}
                now={now}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

interface MembersDialogsProps {
  readonly organization: MembersOrganization;
  readonly canManage: boolean;
  readonly ui: MembersUi;
}

function MembersDialogs({ organization, canManage, ui }: MembersDialogsProps) {
  return (
    <>
      {canManage && (
        <InviteMemberDialog
          open={ui.isInviteOpen}
          organizationId={organization._id}
          onOpenChange={ui.setIsInviteOpen}
        />
      )}
      <RemoveMemberDialog
        organizationId={organization._id}
        organizationName={organization.name}
        member={ui.memberToRemove}
        onClose={ui.handleCloseRemove}
      />
    </>
  );
}

interface MembersContentProps {
  readonly organization: MembersOrganization;
  readonly membersStatus: QueryStatus;
  readonly isInvitationsError: boolean;
  readonly onRetryInvitations: () => void;
  readonly derived: MembersDerived;
  readonly ui: MembersUi;
}

function MembersContent({
  organization,
  membersStatus,
  isInvitationsError,
  onRetryInvitations,
  derived,
  ui,
}: MembersContentProps) {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <MembersHeader
        organization={organization}
        canManage={derived.canManage}
        query={ui.query}
        onQueryChange={ui.handleQueryChange}
        onClearSearch={ui.handleClearSearch}
        onInvite={ui.handleOpenInvite}
      />
      <MembersSections
        organization={organization}
        status={membersStatus}
        derived={derived}
        ui={ui}
      />
      <InvitationsSections
        organizationId={organization._id}
        invitations={derived.visibleInvitations}
        isError={isInvitationsError}
        canCancel={derived.canManage}
        now={ui.now}
        onRetry={onRetryInvitations}
      />
      <MembersDialogs
        organization={organization}
        canManage={derived.canManage}
        ui={ui}
      />
    </div>
  );
}

export function MembersView({ organizationId }: MembersViewProps) {
  const t = useTranslations("members");
  const ui = useMembersUi();
  const data = useMembersData(organizationId, ui.query);
  const { organization, organizations, members, invitations, derived } = data;

  const membersStatus: QueryStatus = {
    isPending: members.isPending,
    isError: members.isError,
    isSuccess: members.isSuccess,
    onRetry: () => void members.refetch(),
  };

  const handleRetryOrganizations = () => void organizations.refetch();

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
        {derived.isOrganizationLoading && <MembersLoadingState />}
        {organizations.isError && (
          <LoadErrorState
            message={t("organizationsError")}
            onRetry={handleRetryOrganizations}
          />
        )}
        {derived.isOrganizationMissing && <OrganizationNotFoundState />}
        {organization !== null && (
          <MembersContent
            organization={organization}
            membersStatus={membersStatus}
            isInvitationsError={invitations.isError}
            onRetryInvitations={() => void invitations.refetch()}
            derived={derived}
            ui={ui}
          />
        )}
      </div>
    </div>
  );
}
