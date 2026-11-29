import {
  createInvitation,
  cancelInvitation,
  InviteRejectedError,
} from "@/services/invitations";
import type { InviteRejectionReason } from "@/services/invitations";
import {
  removeOrganizationMember,
  updateMemberRole,
} from "@/services/organizationMembers";
import type { OrganizationInvitation } from "@/utils/invitations";
import { removeInvitation } from "@/utils/invitations";
import type { OrganizationMember } from "@/utils/members";
import { removeMember, replaceMemberRole } from "@/utils/members";
import type { AssignableRole } from "@/utils/organizationPermissions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ORGANIZATION_INVITATIONS_QUERY_KEY } from "./useOrganizationInvitations";
import { ORGANIZATION_MEMBERS_QUERY_KEY } from "./useOrganizationMembers";

export type InviteMemberErrorKind = InviteRejectionReason | "failed";

function toInviteMemberErrorKind(
  error: Error | null,
): InviteMemberErrorKind | null {
  if (error === null) return null;
  return error instanceof InviteRejectedError ? error.reason : "failed";
}

export function useInviteMember(organizationId: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (input: {
      readonly email: string;
      readonly role: AssignableRole;
    }) => createInvitation({ organizationId, ...input }),
    onSuccess: (invitation) => {
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_INVITATIONS_QUERY_KEY, organizationId],
      });
      toast.success(`Invitation sent to ${invitation.email}`);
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
      toast.success("Role updated");
    },
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
      });
      toast.error("We couldn't change the role. Try again.");
    },
  });
}

export function useRemoveMember(organizationId: string) {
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
      toast.success(`${member.fullName} was removed`);
    },
  });
}

export function useCancelInvitation(organizationId: string) {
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
      toast.success("Invitation cancelled");
    },
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_INVITATIONS_QUERY_KEY, organizationId],
      });
      toast.error("We couldn't cancel the invitation. Try again.");
    },
  });
}
