import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { useLastOrganization } from "@/hooks/useLastOrganization";
import { useOrganizations } from "@/hooks/useOrganizations";
import { track } from "@/services/analytics";
import {
  GuestImportError,
  importGuestProject,
  type GuestImportFailure,
} from "@/services/guestProjects";
import { guestProjectStorage } from "@/stores/guestProject";
import { orderImportOrganizations } from "@/utils/guestImport";
import { buildHomeHref } from "@/utils/organizationRoutes";
import { buildProjectHref } from "@/utils/projectList";
import { editorSessions } from "../bridge/registry";
import { GUEST_SESSION_ID } from "../constants/guest";
import type { SerializedProject } from "../core/serializer";
import { PROJECTS_ORGS_QUERY_KEY } from "../projects";
import { readGuestRecord, type GuestRecord } from "../utils/guestRecord";

type LocalRecord =
  | { readonly kind: "loading" }
  | { readonly kind: "missing" }
  | { readonly kind: "ready"; readonly record: GuestRecord };

interface ImportInput {
  readonly record: GuestRecord;
  readonly organizationIds: readonly string[];
}

interface ImportedProject {
  readonly projectId: string;
  readonly droppedCount: number;
  readonly organizationId: string;
}

export type GuestImportState =
  | { readonly kind: "importing" }
  | { readonly kind: "error"; readonly failure: GuestImportFailure };

const LOADING_RECORD: LocalRecord = { kind: "loading" };

function currentDocument(record: GuestRecord): SerializedProject {
  const live = editorSessions.get(GUEST_SESSION_ID);
  return live === null ? record.document : live.serialize();
}

async function importIntoFirstEditable(
  record: GuestRecord,
  document: SerializedProject,
  organizationIds: readonly string[],
): Promise<ImportedProject> {
  const [organizationId, ...rest] = organizationIds;
  if (organizationId === undefined) throw new GuestImportError("forbidden");
  try {
    const imported = await importGuestProject({
      importId: record.importId,
      organizationId,
      name: record.name,
      document,
    });
    return { ...imported, organizationId };
  } catch (error) {
    const canTryNext =
      error instanceof GuestImportError &&
      error.reason === "forbidden" &&
      rest.length > 0;
    if (!canTryNext) throw error;
    return importIntoFirstEditable(record, document, rest);
  }
}

function readFailure(error: Error | null): GuestImportFailure | null {
  if (error === null) return null;
  return error instanceof GuestImportError ? error.reason : "failed";
}

function readStartFailure(
  organizationsFailed: boolean,
  organizationIds: readonly string[] | null,
  error: Error | null,
): GuestImportFailure | null {
  if (organizationsFailed) return "failed";
  if (organizationIds !== null && organizationIds.length === 0) {
    return "forbidden";
  }
  return readFailure(error);
}

export function useImportGuestProject() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("editor.guest.import");
  const tToasts = useTranslations("editor.toasts");
  const organizations = useOrganizations();
  const lastOrganizationId = useLastOrganization();
  const [local, setLocal] = useState<LocalRecord>(LOADING_RECORD);
  const hasStarted = useRef(false);

  const mutation = useMutation({
    mutationFn: (input: ImportInput) =>
      importIntoFirstEditable(
        input.record,
        currentDocument(input.record),
        input.organizationIds,
      ),
    onSuccess: (imported) => {
      void guestProjectStorage.remove();
      editorSessions.close(GUEST_SESSION_ID);
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY, imported.organizationId],
      });
      track("guest_imported", { droppedCount: imported.droppedCount });
      toast.success(t("saved"));
      if (imported.droppedCount > 0) {
        toast.error(
          tToasts("elementsDropped", { count: imported.droppedCount }),
        );
      }
    },
  });

  const organizationIds =
    organizations.data === undefined
      ? null
      : orderImportOrganizations(organizations.data, lastOrganizationId);
  const canStart = local.kind === "ready" && organizationIds !== null;
  const failure = readStartFailure(
    organizations.isError,
    organizationIds,
    mutation.error,
  );
  const state: GuestImportState =
    failure === null || mutation.isPending
      ? { kind: "importing" }
      : { kind: "error", failure };

  const startImport = () => {
    if (local.kind !== "ready" || organizationIds === null) return;
    if (organizationIds.length === 0 || mutation.isPending) return;
    mutation.mutate(
      { record: local.record, organizationIds },
      {
        onSuccess: (imported) =>
          void router.replace(buildProjectHref(imported.projectId)),
      },
    );
  };

  const retry = () => {
    if (organizations.isError) {
      void organizations.refetch();
      return;
    }
    startImport();
  };

  const startOnce = useEffectEvent(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    startImport();
  });

  const leaveWithoutRecord = useEffectEvent(() => {
    void router.replace(buildHomeHref());
  });

  useEffect(() => {
    const controller = new AbortController();
    void guestProjectStorage.load().then((stored) => {
      if (controller.signal.aborted) return;
      const read = readGuestRecord(stored.value);
      setLocal(
        read === null
          ? { kind: "missing" }
          : { kind: "ready", record: read.record },
      );
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (local.kind === "missing") leaveWithoutRecord();
  }, [local.kind]);

  useEffect(() => {
    if (canStart) startOnce();
  }, [canStart]);

  return { state, retry, isPending: mutation.isPending };
}
