import {
  ASSET_MAX_FILES_PER_BATCH,
  ASSET_MIME_TYPES,
  type AssetUploadErrorReason,
} from "./assets";

export const MAX_PARALLEL_UPLOADS = 3;

export type UploadFailure =
  | "unsupported-type"
  | "too-large"
  | "optimize-failed"
  | "forbidden"
  | "server";

export type UploadStatus =
  | { readonly kind: "waiting" }
  | { readonly kind: "optimizing" }
  | { readonly kind: "uploading"; readonly progress: number }
  | { readonly kind: "failed"; readonly reason: UploadFailure };

export interface UploadQueueItem {
  readonly id: string;
  readonly file: File;
  readonly status: UploadStatus;
}

export interface UploadQueueState {
  readonly items: readonly UploadQueueItem[];
  readonly completed: number;
}

export interface QueuedUpload {
  readonly id: string;
  readonly file: File;
  readonly failure: UploadFailure | null;
}

export type UploadQueueEvent =
  | { readonly kind: "enqueue"; readonly uploads: readonly QueuedUpload[] }
  | { readonly kind: "optimize"; readonly id: string }
  | { readonly kind: "upload"; readonly id: string }
  | {
      readonly kind: "progress";
      readonly id: string;
      readonly progress: number;
    }
  | { readonly kind: "succeeded"; readonly id: string }
  | {
      readonly kind: "failed";
      readonly id: string;
      readonly reason: UploadFailure;
    }
  | { readonly kind: "retry"; readonly id: string }
  | { readonly kind: "dismiss"; readonly id: string };

export interface UploadLimits {
  readonly maxFiles: number;
  readonly acceptedTypes: readonly string[];
}

export interface RejectedUpload {
  readonly file: File;
  readonly reason: "unsupported-type";
}

export interface UploadValidation {
  readonly kind: "accepted";
  readonly files: readonly File[];
  readonly overflow: number;
  readonly rejected: readonly RejectedUpload[];
}

export const ASSET_UPLOAD_LIMITS: UploadLimits = {
  maxFiles: ASSET_MAX_FILES_PER_BATCH,
  acceptedTypes: ASSET_MIME_TYPES,
};

export const ASSET_UPLOAD_ACCEPT = ASSET_MIME_TYPES.join(",");

export const ASSET_UPLOAD_LIMITS_HINT =
  "PNG, JPG, WebP or GIF, up to 1 MB each (larger images are optimized)";

export const UPLOAD_OVERFLOW_MESSAGE = `You can upload up to ${ASSET_MAX_FILES_PER_BATCH} images at a time.`;

export const UPLOAD_FAILURE_MESSAGES: Readonly<Record<UploadFailure, string>> =
  {
    "unsupported-type":
      "This file type isn't supported. Use PNG, JPG, WebP or GIF.",
    "too-large": "This image is too large, even after optimizing (max 1 MB).",
    "optimize-failed": "We couldn't optimize this image.",
    forbidden: "You don't have permission to upload images.",
    server: "We couldn't upload this image. Try again.",
  };

export const EMPTY_UPLOAD_QUEUE: UploadQueueState = { items: [], completed: 0 };

function isActive(status: UploadStatus): boolean {
  return status.kind === "optimizing" || status.kind === "uploading";
}

function countActive(state: UploadQueueState): number {
  return state.items.filter((item) => isActive(item.status)).length;
}

function clampProgress(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  return Math.min(100, Math.max(0, progress));
}

function toQueueItem(upload: QueuedUpload): UploadQueueItem {
  return {
    id: upload.id,
    file: upload.file,
    status:
      upload.failure === null
        ? { kind: "waiting" }
        : { kind: "failed", reason: upload.failure },
  };
}

function updateItem(
  state: UploadQueueState,
  id: string,
  next: (item: UploadQueueItem) => UploadStatus | null,
): UploadQueueState {
  const item = state.items.find((candidate) => candidate.id === id);
  if (item === undefined) return state;
  const status = next(item);
  if (status === null) return state;
  return {
    ...state,
    items: state.items.map((candidate) =>
      candidate.id === id ? { ...candidate, status } : candidate,
    ),
  };
}

function removeItem(state: UploadQueueState, id: string): UploadQueueState {
  if (!state.items.some((item) => item.id === id)) return state;
  return { ...state, items: state.items.filter((item) => item.id !== id) };
}

function enqueue(
  state: UploadQueueState,
  uploads: readonly QueuedUpload[],
): UploadQueueState {
  const fresh = uploads.filter(
    (upload) => !state.items.some((item) => item.id === upload.id),
  );
  if (fresh.length === 0) return state;
  return { ...state, items: [...state.items, ...fresh.map(toQueueItem)] };
}

function completeUpload(state: UploadQueueState, id: string): UploadQueueState {
  const next = removeItem(state, id);
  if (next === state) return state;
  return {
    ...next,
    completed: countUploadsInProgress(next) === 0 ? 0 : state.completed + 1,
  };
}

function resetFinishedBatch(state: UploadQueueState): UploadQueueState {
  if (state.completed === 0 || countUploadsInProgress(state) > 0) return state;
  return { ...state, completed: 0 };
}

export function uploadQueueReducer(
  state: UploadQueueState,
  event: UploadQueueEvent,
): UploadQueueState {
  return resetFinishedBatch(reduceUploadQueue(state, event));
}

function reduceUploadQueue(
  state: UploadQueueState,
  event: UploadQueueEvent,
): UploadQueueState {
  switch (event.kind) {
    case "enqueue":
      return enqueue(state, event.uploads);
    case "optimize":
      return updateItem(state, event.id, (item) =>
        item.status.kind === "waiting" &&
        countActive(state) < MAX_PARALLEL_UPLOADS
          ? { kind: "optimizing" }
          : null,
      );
    case "upload":
      return updateItem(state, event.id, (item) => {
        if (item.status.kind === "optimizing") {
          return { kind: "uploading", progress: 0 };
        }
        return item.status.kind === "waiting" &&
          countActive(state) < MAX_PARALLEL_UPLOADS
          ? { kind: "uploading", progress: 0 }
          : null;
      });
    case "progress":
      return updateItem(state, event.id, (item) => {
        if (item.status.kind !== "uploading") return null;
        const progress = clampProgress(event.progress);
        return progress > item.status.progress
          ? { kind: "uploading", progress }
          : null;
      });
    case "succeeded":
      return completeUpload(state, event.id);
    case "failed":
      return updateItem(state, event.id, (item) =>
        item.status.kind === "failed"
          ? null
          : { kind: "failed", reason: event.reason },
      );
    case "retry":
      return updateItem(state, event.id, (item) =>
        item.status.kind === "failed" ? { kind: "waiting" } : null,
      );
    case "dismiss":
      return removeItem(state, event.id);
  }
}

export function selectUploadsToStart(
  state: UploadQueueState,
): readonly string[] {
  const freeSlots = Math.max(0, MAX_PARALLEL_UPLOADS - countActive(state));
  return state.items
    .filter((item) => item.status.kind === "waiting")
    .slice(0, freeSlots)
    .map((item) => item.id);
}

export function validateUploadBatch(
  files: readonly File[],
  limits: UploadLimits,
): UploadValidation {
  const batch = files.slice(0, Math.max(0, limits.maxFiles));
  const isAccepted = (file: File) => limits.acceptedTypes.includes(file.type);
  return {
    kind: "accepted",
    files: batch.filter(isAccepted),
    overflow: files.length - batch.length,
    rejected: batch
      .filter((file) => !isAccepted(file))
      .map((file) => ({ file, reason: "unsupported-type" })),
  };
}

export function toUploadFailure(reason: AssetUploadErrorReason): UploadFailure {
  if (reason === "unsupported-type") return "unsupported-type";
  if (reason === "too-large") return "too-large";
  if (reason === "forbidden") return "forbidden";
  return "server";
}

export function countUploadsInProgress(state: UploadQueueState): number {
  return state.items.filter((item) => item.status.kind !== "failed").length;
}

export function describeUploadQueue(state: UploadQueueState): string {
  const inProgress = countUploadsInProgress(state);
  if (inProgress === 0) {
    const failed = state.items.length;
    return `${failed} ${failed === 1 ? "upload" : "uploads"} failed`;
  }
  return `Uploading ${state.completed + 1} of ${state.completed + inProgress}`;
}
