import { isOrganizationId } from "@/utils/organizationRoutes";

const LAST_ORGANIZATION_STORAGE_KEY = "dashboard_last_org";

type Listener = () => void;

interface LastOrganizationCell {
  listeners: readonly Listener[];
}

const cell: LastOrganizationCell = { listeners: [] };

export function parseLastOrganizationId(raw: string | null): string | null {
  return isOrganizationId(raw) ? raw : null;
}

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(LAST_ORGANIZATION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function notify() {
  cell.listeners.forEach((listener) => listener());
}

function getSnapshot(): string | null {
  return parseLastOrganizationId(readStorage());
}

function getServerSnapshot(): string | null {
  return null;
}

function subscribe(listener: Listener): () => void {
  cell.listeners = [...cell.listeners, listener];
  window.addEventListener("storage", listener);
  return () => {
    cell.listeners = cell.listeners.filter(
      (candidate) => candidate !== listener,
    );
    window.removeEventListener("storage", listener);
  };
}

function remember(organizationId: string) {
  if (getSnapshot() === organizationId) return;
  try {
    window.localStorage.setItem(LAST_ORGANIZATION_STORAGE_KEY, organizationId);
  } catch {
    return;
  }
  notify();
}

function forget(organizationId: string) {
  if (getSnapshot() !== organizationId) return;
  try {
    window.localStorage.removeItem(LAST_ORGANIZATION_STORAGE_KEY);
  } catch {
    return;
  }
  notify();
}

export const lastOrganizationStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  remember,
  forget,
};
