import { track } from "@/analytics/client";
import {
  createInvitation,
  cancelInvitation,
  InviteRejectedError,
} from "@/features/members/services/invitations";
import type { InviteRejectionReason } from "@/features/members/services/invitations";
import {
  removeOrganizationMember,
  updateMemberRole,
} from "@/features/members/services/organization-members";
import type { OrganizationInvitation } from "@/domain/invitations";
import { removeInvitation } from "@/domain/invitations";
import type { OrganizationMember } from "@/domain/members";
import { removeMember, replaceMemberRole } from "@/domain/members";
import type { AssignableRole } from "@/domain/organization-permissions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ORGANIZATION_INVITATIONS_QUERY_KEY } from "./useOrganizationInvitations";
import { ORGANIZATION_MEMBERS_QUERY_KEY } from "./useOrganizationMembers";
import { useTranslations } from "next-intl";

export type InviteMemberErrorKind = InviteRejectionReason | "failed";

function toInviteMemberErrorKind(
  error: Error | null,
): InviteMemberErrorKind | null {
  if (error === null) return null;
  return error instanceof InviteRejectedError ? error.reason : "failed";
}

export function useInviteMember(organizationId: string) {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (input: {
      readonly email: string;
      readonly role: AssignableRole;
    }) => createInvitation({ organizationId, ...input }),
    onSuccess: (invitation, { role }) => {
      track("member_invited", { role });
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_INVITATIONS_QUERY_KEY, organizationId],
      });
      toast.success(t("invitationSent", { email: invitation.email }));
    },
  });

  return {
    invite: mutation.mutate,
    reset: mutation.reset,
    isPending: mutation.isPending,
    errorKind: toInviteMemberErrorKind(mutation.error),
  };
}

export function useUpdateMemberRole(organizationId: string) {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      readonly memberId: string;
      readonly role: AssignableRole;
    }) => updateMemberRole({ organizationId, ...input }),
    onSuccess: (updated) => {
      queryClient.setQueryData<readonly OrganizationMember[]>(
        [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
        (current) =>
          current === undefined
            ? current
            : replaceMemberRole(current, updated.memberId, updated.role),
      );
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
      });
      toast.success(t("roleUpdated"));
    },
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
      });
      toast.error(t("roleUpdateFailed"));
    },
  });
}

export function useRemoveMember(organizationId: string) {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (member: OrganizationMember) =>
      removeOrganizationMember({ organizationId, memberId: member.userId }),
    onSuccess: (memberId, member) => {
      queryClient.setQueryData<readonly OrganizationMember[]>(
        [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
        (current) =>
          current === undefined ? current : removeMember(current, memberId),
      );
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
      });
      toast.success(t("memberRemoved", { name: member.fullName }));
    },
  });
}

export function useCancelInvitation(organizationId: string) {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelInvitation,
    onSuccess: (invitationId) => {
      queryClient.setQueryData<readonly OrganizationInvitation[]>(
        [ORGANIZATION_INVITATIONS_QUERY_KEY, organizationId],
        (current) =>
          current === undefined
            ? current
            : removeInvitation(current, invitationId),
      );
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_INVITATIONS_QUERY_KEY, organizationId],
      });
      toast.success(t("invitationCancelled"));
    },
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_INVITATIONS_QUERY_KEY, organizationId],
      });
      toast.error(t("invitationCancelFailed"));
    },
  });
}
