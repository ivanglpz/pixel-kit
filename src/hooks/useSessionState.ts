import { useStore } from "@/hooks/useStore";
import type { SessionState } from "@/domain/auth-next";
import Cookies from "js-cookie";

const SESSION_COOKIE = "accessToken";

export function hasSessionCookie(): boolean {
  return Cookies.get(SESSION_COOKIE) !== undefined;
}

function subscribe(): () => void {
  return () => {};
}

function getSnapshot(): SessionState {
  return hasSessionCookie() ? "signed-in" : "signed-out";
}

function getServerSnapshot(): SessionState {
  return "signed-out";
}

export function useSessionState(): SessionState {
  return useStore({ subscribe, getSnapshot, getServerSnapshot });
}
