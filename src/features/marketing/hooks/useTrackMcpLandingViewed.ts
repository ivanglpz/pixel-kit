import { track } from "@/analytics/client";
import { hasSessionCookie } from "@/hooks/useSessionState";
import { useEffect, useEffectEvent, useRef } from "react";

export function mcpLandingViewProperties(
  alreadyReported: boolean,
  signedIn: boolean,
): { readonly signed_in: boolean } | null {
  return alreadyReported ? null : { signed_in: signedIn };
}

export function useTrackMcpLandingViewed() {
  const hasReported = useRef(false);

  const report = useEffectEvent(() => {
    const properties = mcpLandingViewProperties(
      hasReported.current,
      hasSessionCookie(),
    );
    if (properties === null) return;
    hasReported.current = true;
    track("mcp_landing_viewed", properties);
  });

  useEffect(() => {
    report();
  }, []);
}
