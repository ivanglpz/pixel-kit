import { useEffect, useEffectEvent } from "react";
import type { OAuthProvider } from "@/domain/oauth";
import {
  encodePendingLogin,
  PENDING_LOGIN_KEY,
  readAbandonedLogin,
} from "@/editor/guest/utils/pending-login";

export function markPendingLogin(provider: OAuthProvider) {
  try {
    window.sessionStorage.setItem(
      PENDING_LOGIN_KEY,
      encodePendingLogin({ provider, startedAt: Date.now() }),
    );
  } catch {
    return;
  }
}

function takeAbandonedLogin(): OAuthProvider | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_LOGIN_KEY);
    window.sessionStorage.removeItem(PENDING_LOGIN_KEY);
    return readAbandonedLogin(raw, Date.now());
  } catch {
    return null;
  }
}

export function useAbandonedLogin(
  onAbandoned: (provider: OAuthProvider) => void,
) {
  const checkAbandoned = useEffectEvent(() => {
    const provider = takeAbandonedLogin();
    if (provider !== null) onAbandoned(provider);
  });

  useEffect(() => {
    checkAbandoned();
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) checkAbandoned();
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);
}
