import { createLocalStorageCell } from "@/lib/local-storage-cell";
import { isOrganizationId } from "@/utils/organizationRoutes";

const LAST_ORGANIZATION_STORAGE_KEY = "dashboard_last_org";

export function parseLastOrganizationId(raw: string | null): string | null {
  return isOrganizationId(raw) ? raw : null;
}

const cell = createLocalStorageCell({
  key: LAST_ORGANIZATION_STORAGE_KEY,
  parse: parseLastOrganizationId,
  serverSnapshot: null,
  saveError: { kind: "silent" },
});

function remember(organizationId: string) {
  if (cell.getSnapshot() === organizationId) return;
  cell.write(organizationId);
}

function forget(organizationId: string) {
  if (cell.getSnapshot() !== organizationId) return;
  cell.write(null);
}

export const lastOrganizationStore = {
  subscribe: cell.subscribe,
  getSnapshot: cell.getSnapshot,
  getServerSnapshot: cell.getServerSnapshot,
  remember,
  forget,
};
