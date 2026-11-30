import { isAxiosError } from "axios";
import { isRecord, loadProject, type DocumentState } from "@/editor/document";
import type {
  GuestImportFailure,
  GuestImportRequest,
} from "@/domain/guest-import";
import { api } from "@/services/axios";

const GUEST_TEMPLATE_TIMEOUT_MS = 5_000;
const GUEST_IMPORT_TIMEOUT_MS = 30_000;

export interface GuestTemplate {
  readonly name: string;
  readonly doc: DocumentState;
}

export interface GuestImportResponse {
  readonly projectId: string;
  readonly droppedCount: number;
}

export type { GuestImportFailure };

export class GuestImportError extends Error {
  readonly reason: GuestImportFailure;

  constructor(reason: GuestImportFailure) {
    super(`The guest project import failed (${reason})`);
    this.reason = reason;
  }
}

function toGuestTemplate(body: unknown): GuestTemplate {
  if (!isRecord(body) || typeof body.name !== "string") {
    throw new Error("The guest template response has an unexpected shape");
  }
  const loaded = loadProject(body.document);
  if (loaded.kind === "invalid" || loaded.doc.pages.length === 0) {
    throw new Error("The guest template document couldn't be read");
  }
  return { name: body.name, doc: loaded.doc };
}

function toGuestImportResponse(body: unknown): GuestImportResponse {
  if (
    !isRecord(body) ||
    typeof body.projectId !== "string" ||
    typeof body.droppedCount !== "number"
  ) {
    throw new GuestImportError("failed");
  }
  return { projectId: body.projectId, droppedCount: body.droppedCount };
}

function toImportFailure(error: unknown): GuestImportFailure {
  if (!isAxiosError(error)) return "failed";
  const status = error.response?.status;
  if (status === 400 || status === 413) return "rejected";
  if (status === 403) return "forbidden";
  return "failed";
}

export const fetchGuestTemplate = async (
  signal: AbortSignal,
): Promise<GuestTemplate> => {
  const response = await api.get<unknown>("/guest/template", {
    signal,
    timeout: GUEST_TEMPLATE_TIMEOUT_MS,
  });
  return toGuestTemplate(response.data);
};

export const importGuestProject = async (
  request: GuestImportRequest,
): Promise<GuestImportResponse> => {
  try {
    const response = await api.post<unknown>("/projects/import", request, {
      timeout: GUEST_IMPORT_TIMEOUT_MS,
    });
    return toGuestImportResponse(response.data);
  } catch (error) {
    if (error instanceof GuestImportError) throw error;
    throw new GuestImportError(toImportFailure(error));
  }
};
