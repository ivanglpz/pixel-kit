import { createListeners } from "@/lib/store";
import { v4 as createUploadId } from "uuid";
import {
  toAssetUploadError,
  uploadAsset,
  type UploadAssetParams,
} from "@/features/assets/services/assets";
import {
  ASSET_MAX_BYTES,
  ASSET_MIME_TYPES,
  type AssetSummary,
} from "@/domain/assets";
import {
  ASSET_UPLOAD_LIMITS,
  EMPTY_UPLOAD_QUEUE,
  selectUploadsToStart,
  toUploadFailure,
  uploadQueueReducer,
  validateUploadBatch,
  type QueuedUpload,
  type UploadFailure,
  type UploadQueueEvent,
  type UploadQueueState,
  type UploadValidation,
} from "@/features/assets/utils/asset-uploads";
import { canDecodeImage, optimizeImageFile } from "@/utils/opt-img";
import { IMAGE_MAX_SIDE_PX } from "@/utils/image-optimize";

export interface UploadHandlers {
  readonly onUploaded: (asset: AssetSummary, file: File) => void;
  readonly onFailed: (failure: UploadFailure, file: File) => void;
}

export interface AssetUploadsSnapshot {
  readonly queue: UploadQueueState;
  readonly previews: Readonly<Record<string, string>>;
  readonly recentAssetIds: readonly string[];
}

export interface AssetUploadsDeps {
  readonly upload: (params: UploadAssetParams) => Promise<AssetSummary>;
  readonly optimize: (file: File) => Promise<File | null>;
  readonly canDecode: (file: File) => Promise<boolean>;
  readonly createPreview: (file: File) => string;
  readonly revokePreview: (url: string) => void;
}

interface UploadEntry {
  readonly projectId: string;
  readonly file: File;
  readonly handlers: UploadHandlers;
}

interface AssetUploadsCell {
  readonly snapshots: Readonly<Record<string, AssetUploadsSnapshot>>;
  readonly entries: Readonly<Record<string, UploadEntry>>;
}

type PreparedFile =
  | { readonly kind: "ready"; readonly file: File }
  | { readonly kind: "failed"; readonly failure: UploadFailure };

const EMPTY_SNAPSHOT: AssetUploadsSnapshot = {
  queue: EMPTY_UPLOAD_QUEUE,
  previews: {},
  recentAssetIds: [],
};

function omitKey<Value>(
  record: Readonly<Record<string, Value>>,
  key: string,
): Readonly<Record<string, Value>> {
  return Object.fromEntries(
    Object.entries(record).filter(([candidate]) => candidate !== key),
  );
}

interface StoreCore {
  readonly read: () => AssetUploadsCell;
  readonly write: (next: AssetUploadsCell) => void;
  readonly deps: AssetUploadsDeps;
  readonly notify: () => void;
}

function readSnapshot(
  core: StoreCore,
  projectId: string,
): AssetUploadsSnapshot {
  return core.read().snapshots[projectId] ?? EMPTY_SNAPSHOT;
}

function writeSnapshot(
  core: StoreCore,
  projectId: string,
  next: AssetUploadsSnapshot,
) {
  if (next === readSnapshot(core, projectId)) return;
  const cell = core.read();
  core.write({
    ...cell,
    snapshots: { ...cell.snapshots, [projectId]: next },
  });
  core.notify();
}

function dispatchEvent(
  core: StoreCore,
  projectId: string,
  event: UploadQueueEvent,
) {
  const current = readSnapshot(core, projectId);
  const queue = uploadQueueReducer(current.queue, event);
  if (queue === current.queue) return;
  writeSnapshot(core, projectId, { ...current, queue });
}

function forgetUpload(core: StoreCore, projectId: string, id: string) {
  const current = readSnapshot(core, projectId);
  const preview = current.previews[id];
  if (preview !== undefined) core.deps.revokePreview(preview);
  const cell = core.read();
  core.write({ ...cell, entries: omitKey(cell.entries, id) });
  writeSnapshot(core, projectId, {
    ...current,
    previews: omitKey(current.previews, id),
  });
}

async function prepareFile(
  deps: AssetUploadsDeps,
  file: File,
): Promise<PreparedFile> {
  const optimized = await deps.optimize(file).catch(() => null);
  if (optimized !== null) return { kind: "ready", file: optimized };
  if (file.size <= ASSET_MAX_BYTES) return { kind: "ready", file };
  const isDecodable = await deps.canDecode(file);
  return {
    kind: "failed",
    failure: isDecodable ? "too-large" : "optimize-failed",
  };
}

function failEntry(core: StoreCore, id: string, failure: UploadFailure) {
  const entry = core.read().entries[id];
  if (entry === undefined) return;
  dispatchEvent(core, entry.projectId, { kind: "failed", id, reason: failure });
  entry.handlers.onFailed(failure, entry.file);
}

function succeedEntry(core: StoreCore, id: string, asset: AssetSummary) {
  const entry = core.read().entries[id];
  if (entry === undefined) return;
  dispatchEvent(core, entry.projectId, { kind: "succeeded", id });
  forgetUpload(core, entry.projectId, id);
  const current = readSnapshot(core, entry.projectId);
  writeSnapshot(core, entry.projectId, {
    ...current,
    recentAssetIds: [...current.recentAssetIds, asset._id],
  });
  entry.handlers.onUploaded(asset, entry.file);
}

async function runEntry(core: StoreCore, entry: UploadEntry, id: string) {
  const prepared = await prepareFile(core.deps, entry.file);
  if (prepared.kind === "failed") {
    failEntry(core, id, prepared.failure);
    return;
  }
  dispatchEvent(core, entry.projectId, { kind: "upload", id });
  try {
    const asset = await core.deps.upload({
      projectId: entry.projectId,
      file: prepared.file,
      onProgress: (progress) =>
        dispatchEvent(core, entry.projectId, {
          kind: "progress",
          id,
          progress,
        }),
    });
    succeedEntry(core, id, asset);
  } catch (error) {
    failEntry(core, id, toUploadFailure(toAssetUploadError(error).reason));
  }
}

function pumpQueue(core: StoreCore, projectId: string) {
  selectUploadsToStart(readSnapshot(core, projectId).queue).forEach((id) => {
    const entry = core.read().entries[id];
    if (entry === undefined) return;
    dispatchEvent(core, projectId, { kind: "optimize", id });
    void runEntry(core, entry, id).finally(() => pumpQueue(core, projectId));
  });
}

function buildQueuedUploads(
  validation: UploadValidation,
): readonly QueuedUpload[] {
  return [
    ...validation.files.map((file) => ({
      id: createUploadId(),
      file,
      failure: null,
    })),
    ...validation.rejected.map((rejected) => ({
      id: createUploadId(),
      file: rejected.file,
      failure: rejected.reason,
    })),
  ];
}

function registerEntries(
  core: StoreCore,
  projectId: string,
  uploads: readonly QueuedUpload[],
  handlers: UploadHandlers,
) {
  const cell = core.read();
  core.write({
    ...cell,
    entries: {
      ...cell.entries,
      ...Object.fromEntries(
        uploads.map((upload) => [
          upload.id,
          { projectId, file: upload.file, handlers },
        ]),
      ),
    },
  });
}

function writeEnqueued(
  core: StoreCore,
  projectId: string,
  uploads: readonly QueuedUpload[],
) {
  const current = readSnapshot(core, projectId);
  writeSnapshot(core, projectId, {
    ...current,
    queue: uploadQueueReducer(current.queue, { kind: "enqueue", uploads }),
    previews: {
      ...current.previews,
      ...Object.fromEntries(
        uploads
          .filter((upload) => upload.failure === null)
          .map((upload) => [upload.id, core.deps.createPreview(upload.file)]),
      ),
    },
  });
}

function enqueueUploads(
  core: StoreCore,
  projectId: string,
  files: readonly File[],
  handlers: UploadHandlers,
): UploadValidation {
  const validation = validateUploadBatch(files, ASSET_UPLOAD_LIMITS);
  const uploads = buildQueuedUploads(validation);
  if (uploads.length === 0) return validation;
  registerEntries(core, projectId, uploads, handlers);
  writeEnqueued(core, projectId, uploads);
  validation.rejected.forEach((rejected) =>
    handlers.onFailed(rejected.reason, rejected.file),
  );
  pumpQueue(core, projectId);
  return validation;
}

function clearRecentAssets(
  core: StoreCore,
  projectId: string,
  assetIds: readonly string[],
) {
  const current = readSnapshot(core, projectId);
  const recentAssetIds = current.recentAssetIds.filter(
    (assetId) => !assetIds.includes(assetId),
  );
  if (recentAssetIds.length === current.recentAssetIds.length) return;
  writeSnapshot(core, projectId, { ...current, recentAssetIds });
}

export function createAssetUploadsStore(deps: AssetUploadsDeps) {
  const { subscribe, notify } = createListeners({ storageEvents: false });
  const cell: { current: AssetUploadsCell } = {
    current: { snapshots: {}, entries: {} },
  };
  const core: StoreCore = {
    read: () => cell.current,
    write: (next) => {
      cell.current = next;
    },
    deps,
    notify,
  };

  const retry = (projectId: string, id: string) => {
    dispatchEvent(core, projectId, { kind: "retry", id });
    pumpQueue(core, projectId);
  };

  const dismiss = (projectId: string, id: string) => {
    dispatchEvent(core, projectId, { kind: "dismiss", id });
    forgetUpload(core, projectId, id);
  };

  return {
    subscribe,
    getSnapshot: (projectId: string) => readSnapshot(core, projectId),
    getServerSnapshot: () => EMPTY_SNAPSHOT,
    enqueue: (
      projectId: string,
      files: readonly File[],
      handlers: UploadHandlers,
    ) => enqueueUploads(core, projectId, files, handlers),
    retry,
    dismiss,
    clearRecent: (projectId: string, assetIds: readonly string[]) =>
      clearRecentAssets(core, projectId, assetIds),
  };
}

export const assetUploadsStore = createAssetUploadsStore({
  upload: uploadAsset,
  optimize: (file) =>
    optimizeImageFile({
      file,
      maxSide: IMAGE_MAX_SIDE_PX,
      maxBytes: ASSET_MAX_BYTES,
      acceptedTypes: ASSET_MIME_TYPES,
    }),
  canDecode: canDecodeImage,
  createPreview: (file) => URL.createObjectURL(file),
  revokePreview: (url) => URL.revokeObjectURL(url),
});
