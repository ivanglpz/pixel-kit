import { fetchPendingInvitations } from "@/features/members/services/invitations";
import { useQuery } from "@tanstack/react-query";

export const PENDING_INVITATIONS_QUERY_KEY = "pending-invitations";

const PENDING_INVITATIONS_STALE_TIME_MS = 60 * 1000;

export function usePendingInvitations() {
  return useQuery({
    queryKey: [PENDING_INVITATIONS_QUERY_KEY],
    queryFn: ({ signal }) => fetchPendingInvitations(signal),
    staleTime: PENDING_INVITATIONS_STALE_TIME_MS,
    refetchOnWindowFocus: true,
  });
}
