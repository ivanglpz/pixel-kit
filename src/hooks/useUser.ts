import { meUser, type UserProfile } from "@/services/users";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

export type { UserProfile };

export const USER_QUERY_KEY = "profile";

const USER_STALE_TIME_MS = 5 * 60 * 1000;

export function useUser() {
  const query = useQuery({
    queryKey: [USER_QUERY_KEY],
    queryFn: meUser,
    staleTime: USER_STALE_TIME_MS,
  });

  useEffect(() => {
    if (!query.data) return;

    void import("../../instrumentation-client").then(({ identifyPostHogUser }) =>
      identifyPostHogUser(query.data),
    );
  }, [query.data]);

  return query;
}
