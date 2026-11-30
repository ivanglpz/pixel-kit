import { identifyUser } from "@/analytics/client";
import { useEffect } from "react";
import { useUser } from "./useUser";

export function useIdentifyAnalyticsUser() {
  const { data: user } = useUser();
  const userId = user?.userId;

  useEffect(() => {
    if (userId !== undefined) identifyUser(userId);
  }, [userId]);
}
