import { track } from "@/analytics/client";
import {
  acceptInvitation,
  rejectInvitation,
} from "@/features/members/services/invitations";
import type { PendingInvitation } from "@/utils/invitations";
import { removeInvitation } from "@/utils/invitations";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import type { OrganizationSummary } from "@/utils/organizations";
import { addOrganization } from "@/utils/organizations";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { toast } from "sonner";
import { ORGANIZATIONS_QUERY_KEY } from "@/hooks/useOrganizations";
import { PENDING_INVITATIONS_QUERY_KEY } from "./usePendingInvitations";
import { useTranslations } from "next-intl";

function useForgetPendingInvitation(onEmptied: () => void) {
  const queryClient = useQueryClient();

  return (invitationId: string) => {
    const remaining = queryClient.setQueryData<readonly PendingInvitation[]>(
      [PENDING_INVITATIONS_QUERY_KEY],
      (current) =>
        current === undefined
          ? current
          : removeInvitation(current, invitationId),
    );
    void queryClient.invalidateQueries({
      queryKey: [PENDING_INVITATIONS_QUERY_KEY],
    });
    if (remaining !== undefined && remaining.length === 0) onEmptied();
  };
}

export function useAcceptInvitation(onEmptied: () => void) {
  const t = useTranslations("toasts");
  const router = useRouter();
  const queryClient = useQueryClient();
  const forgetPendingInvitation = useForgetPendingInvitation(onEmptied);

  return useMutation({
    mutationFn: (invitation: PendingInvitation) =>
      acceptInvitation(invitation._id),
    onSuccess: (organization, invitation) => {
      track("invitation_accepted");
      forgetPendingInvitation(invitation._id);
      queryClient.setQueryData<readonly OrganizationSummary[]>(
        [ORGANIZATIONS_QUERY_KEY],
        (current) =>
          current === undefined
            ? current
            : addOrganization(current, organization),
      );
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATIONS_QUERY_KEY],
      });
      toast.success(t("joinedOrganization", { name: organization.name }), {
        action: {
          label: t("open"),
          onClick: () => {
            void router.push(buildOrganizationHref(organization._id));
          },
        },
      });
    },
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: [PENDING_INVITATIONS_QUERY_KEY],
      });
    },
  });
}

export function useDeclineInvitation(onEmptied: () => void) {
  const t = useTranslations("toasts");
  const queryClient = useQueryClient();
  const forgetPendingInvitation = useForgetPendingInvitation(onEmptied);

  return useMutation({
    mutationFn: (invitation: PendingInvitation) =>
      rejectInvitation(invitation._id),
    onSuccess: (invitationId) => {
      forgetPendingInvitation(invitationId);
      toast(t("invitationDeclined"));
    },
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: [PENDING_INVITATIONS_QUERY_KEY],
      });
    },
  });
}
