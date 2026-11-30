import type { SessionState } from "@/utils/remix";
import Cookies from "js-cookie";
import { useSyncExternalStore } from "react";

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
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
