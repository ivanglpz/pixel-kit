import { meUser, type UserProfile } from "@/features/account/services/users";
import { useQuery } from "@tanstack/react-query";

export type { UserProfile };

export const USER_QUERY_KEY = "profile";

const USER_STALE_TIME_MS = 5 * 60 * 1000;

export function useUser() {
  return useQuery({
    queryKey: [USER_QUERY_KEY],
    queryFn: meUser,
    staleTime: USER_STALE_TIME_MS,
  });
}
