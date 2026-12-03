import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/router";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import {
  useLastOrganization,
  useOrganizations,
} from "@/features/organizations";
import { track } from "@/analytics/client";
import {
  GuestImportError,
  importGuestProject,
} from "@/editor/guest/services/guest-projects";
import { guestProjectsStore } from "@/editor/guest/stores/guest-projects";
import {
  orderImportOrganizations,
  planGuestImport,
  summarizeGuestImport,
  type GuestImportFailure,
  type GuestImportResult,
  type GuestImportSelection,
  type GuestImportSummary,
} from "@/domain/guest-import";
import {
  buildHomeHref,
  buildOrganizationHref,
  buildProjectHref,
} from "@/config/routes";
import { editorSessions } from "@/editor/bridge/registry";
import type { SerializedProject } from "@/editor/core/serializer";
import { readGuestRecords } from "@/editor/guest/utils/guest-projects";
import type { GuestRecord } from "@/editor/guest/utils/guest-record";
import { guestSessionId } from "@/editor/guest/utils/guest-source";
import { PROJECTS_ORGS_QUERY_KEY } from "@/hooks/useProjects";

type LocalProjects =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly records: readonly GuestRecord[] };

interface ImportInput {
  readonly records: readonly GuestRecord[];
  readonly organizationIds: readonly string[];
}

export interface GuestImportFailedProject {
  readonly record: GuestRecord;
  readonly reason: GuestImportFailure;
}

export type GuestImportState =
  | { readonly kind: "loading" }
  | { readonly kind: "picking"; readonly records: readonly GuestRecord[] }
  | { readonly kind: "importing"; readonly count: number }
  | {
      readonly kind: "partial";
      readonly failed: readonly GuestImportFailedProject[];
    }
  | { readonly kind: "error"; readonly failure: GuestImportFailure };

type ImportResults = Readonly<Record<string, GuestImportResult>>;

const LOADING_PROJECTS: LocalProjects = { kind: "loading" };
const NO_RESULTS: ImportResults = {};

function currentDocument(record: GuestRecord): SerializedProject {
  const live = editorSessions.get(guestSessionId(record.importId));
  return live === null ? record.document : live.serialize();
}

async function importIntoFirstEditable(
  record: GuestRecord,
  organizationIds: readonly string[],
): Promise<GuestImportResult> {
  const [organizationId, ...rest] = organizationIds;
  if (organizationId === undefined) {
    return { kind: "failed", importId: record.importId, reason: "forbidden" };
  }
  try {
    const imported = await importGuestProject({
      importId: record.importId,
      organizationId,
      name: record.name,
      document: currentDocument(record),
    });
    return {
      kind: "ok",
      importId: record.importId,
      projectId: imported.projectId,
      organizationId,
      droppedCount: imported.droppedCount,
    };
  } catch (error) {
    const reason = error instanceof GuestImportError ? error.reason : "failed";
    if (reason === "forbidden" && rest.length > 0) {
      return importIntoFirstEditable(record, rest);
    }
    return { kind: "failed", importId: record.importId, reason };
  }
}

async function importInSeries(
  input: ImportInput,
): Promise<readonly GuestImportResult[]> {
  return input.records.reduce<Promise<readonly GuestImportResult[]>>(
    async (previous, record) => {
      const done = await previous;
      const result = await importIntoFirstEditable(
        record,
        input.organizationIds,
      );
      return [...done, result];
    },
    Promise.resolve([]),
  );
}

function mergeResults(
  current: ImportResults,
  results: readonly GuestImportResult[],
): ImportResults {
  return {
    ...current,
    ...Object.fromEntries(results.map((result) => [result.importId, result])),
  };
}

function toFailedProjects(
  summary: GuestImportSummary,
  records: readonly GuestRecord[],
): readonly GuestImportFailedProject[] {
  if (summary.kind !== "partial") return [];
  return summary.failures.flatMap((failure) => {
    const record = records.find(
      (candidate) => candidate.importId === failure.importId,
    );
    return record === undefined ? [] : [{ record, reason: failure.reason }];
  });
}

function readStartFailure(
  organizationsFailed: boolean,
  organizationIds: readonly string[] | null,
): GuestImportFailure | null {
  if (organizationsFailed) return "failed";
  if (organizationIds !== null && organizationIds.length === 0) {
    return "forbidden";
  }
  return null;
}

interface ImportStateInput {
  readonly local: LocalProjects;
  readonly startFailure: GuestImportFailure | null;
  readonly pendingCount: number | null;
  readonly summary: GuestImportSummary;
  readonly organizationsReady: boolean;
}

function resolvePartialState(
  summary: Extract<GuestImportSummary, { kind: "partial" }>,
  local: Extract<LocalProjects, { kind: "ready" }>,
): GuestImportState {
  const failed = toFailedProjects(summary, local.records);
  const [only] = failed;
  if (local.records.length === 1 && only !== undefined && failed.length === 1) {
    return { kind: "error", failure: only.reason };
  }
  return { kind: "partial", failed };
}

function resolveImportState({
  local,
  startFailure,
  pendingCount,
  summary,
  organizationsReady,
}: ImportStateInput): GuestImportState {
  if (startFailure !== null) return { kind: "error", failure: startFailure };
  if (pendingCount !== null) return { kind: "importing", count: pendingCount };
  if (local.kind === "loading" || !organizationsReady) {
    return { kind: "loading" };
  }
  if (summary.kind === "done") {
    return { kind: "importing", count: summary.importedCount };
  }
  if (summary.kind === "partial") return resolvePartialState(summary, local);
  if (local.records.length === 1) {
    return { kind: "importing", count: 1 };
  }
  return { kind: "picking", records: local.records };
}

export function useImportGuestProjects() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("editor.guest.import");
  const tToasts = useTranslations("editor.toasts");
  const organizations = useOrganizations();
  const lastOrganizationId = useLastOrganization();
  const [local, setLocal] = useState<LocalProjects>(LOADING_PROJECTS);
  const [results, setResults] = useState<ImportResults>(NO_RESULTS);

  const mutation = useMutation({ mutationFn: importInSeries });

  const organizationIds =
    organizations.data === undefined
      ? null
      : orderImportOrganizations(organizations.data, lastOrganizationId);
  const summary = summarizeGuestImport(Object.values(results));
  const pendingCount = mutation.isPending
    ? mutation.variables.records.length
    : null;
  const state = resolveImportState({
    local,
    startFailure: readStartFailure(organizations.isError, organizationIds),
    pendingCount,
    summary,
    organizationsReady: organizationIds !== null,
  });
  const localCount = local.kind === "ready" ? local.records.length : null;
  const canStart = organizationIds !== null && organizationIds.length > 0;

  const finishImport = async (finished: GuestImportSummary) => {
    if (finished.kind === "empty") return;
    await Promise.all(
      finished.removeIds.map((importId) => {
        editorSessions.close(guestSessionId(importId));
        return guestProjectsStore.remove(importId);
      }),
    );
    finished.organizationIds.forEach((organizationId) => {
      void queryClient.invalidateQueries({
        queryKey: [PROJECTS_ORGS_QUERY_KEY, organizationId],
      });
    });
    if (finished.kind !== "done") return;
    track("guest_imported", { droppedCount: finished.droppedCount });
    toast.success(
      finished.importedCount === 1
        ? t("saved")
        : t("savedMany", { count: finished.importedCount }),
    );
    if (finished.droppedCount > 0) {
      toast.error(tToasts("elementsDropped", { count: finished.droppedCount }));
    }
    void router.replace(
      finished.destination.kind === "project"
        ? buildProjectHref(finished.destination.projectId)
        : buildOrganizationHref(finished.destination.organizationId),
    );
  };

  const runImport = (records: readonly GuestRecord[]) => {
    if (organizationIds === null || organizationIds.length === 0) return;
    if (records.length === 0 || mutation.isPending) return;
    mutation.mutate(
      { records, organizationIds },
      {
        onSuccess: (batch) => {
          const merged = mergeResults(results, batch);
          setResults(merged);
          void finishImport(summarizeGuestImport(Object.values(merged)));
        },
      },
    );
  };

  const start = (selection: GuestImportSelection) => {
    if (local.kind !== "ready") return;
    runImport(planGuestImport(local.records, selection));
  };

  const retry = () => {
    if (organizations.isError) {
      void organizations.refetch();
      return;
    }
    if (state.kind === "partial") {
      runImport(state.failed.map((failed) => failed.record));
      return;
    }
    start({ kind: "all" });
  };

  const autoStart = useEffectEvent(() => start({ kind: "all" }));

  const leaveWithoutProjects = useEffectEvent(() => {
    void router.replace(buildHomeHref());
  });

  useEffect(() => {
    const controller = new AbortController();
    void guestProjectsStore.list().then((listed) => {
      if (controller.signal.aborted) return;
      setLocal({ kind: "ready", records: readGuestRecords(listed.values) });
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (localCount === 0) leaveWithoutProjects();
  }, [localCount]);

  useEffect(() => {
    if (localCount === 1 && canStart && mutation.isIdle) autoStart();
  }, [localCount, canStart, mutation.isIdle]);

  return { state, start, retry, isPending: mutation.isPending };
}
