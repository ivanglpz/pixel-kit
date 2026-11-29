import { v4 as createUploadId } from "uuid";
import {
  toAssetUploadError,
  uploadAsset,
  type UploadAssetParams,
} from "@/services/assets";
import { ASSET_MAX_BYTES, type AssetSummary } from "@/utils/assets";
import {
  ASSET_UPLOAD_LIMITS,
  EMPTY_UPLOAD_QUEUE,
  selectUploadsToStart,
  toUploadFailure,
  uploadQueueReducer,
  validateUploadBatch,
  type UploadFailure,
  type UploadQueueEvent,
  type UploadQueueState,
  type UploadValidation,
} from "@/utils/assetUploads";
import { optimizeImageFile } from "@/utils/opt-img";

const OPTIMIZE_QUALITY = 80;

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

type Listener = () => void;

interface AssetUploadsCell {
  snapshots: Readonly<Record<string, AssetUploadsSnapshot>>;
  entries: Readonly<Record<string, UploadEntry>>;
  listeners: readonly Listener[];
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

export function createAssetUploadsStore(deps: AssetUploadsDeps) {
  const cell: AssetUploadsCell = { snapshots: {}, entries: {}, listeners: [] };

  const getSnapshot = (projectId: string): AssetUploadsSnapshot =>
    cell.snapshots[projectId] ?? EMPTY_SNAPSHOT;

  const notify = () => cell.listeners.forEach((listener) => listener());

  const write = (projectId: string, next: AssetUploadsSnapshot) => {
    if (next === getSnapshot(projectId)) return;
    cell.snapshots = { ...cell.snapshots, [projectId]: next };
    notify();
  };

  const dispatch = (projectId: string, event: UploadQueueEvent) => {
    const current = getSnapshot(projectId);
    const queue = uploadQueueReducer(current.queue, event);
    if (queue === current.queue) return;
    write(projectId, { ...current, queue });
  };

  const forget = (projectId: string, id: string) => {
    const current = getSnapshot(projectId);
    const preview = current.previews[id];
    if (preview !== undefined) deps.revokePreview(preview);
    cell.entries = omitKey(cell.entries, id);
    write(projectId, { ...current, previews: omitKey(current.previews, id) });
  };

  const prepare = async (file: File): Promise<PreparedFile> => {
    if (file.size <= ASSET_MAX_BYTES) return { kind: "ready", file };
    const optimized = await deps.optimize(file).catch(() => null);
    if (optimized !== null) return { kind: "ready", file: optimized };
    const isDecodable = await deps.canDecode(file);
    return {
      kind: "failed",
      failure: isDecodable ? "too-large" : "optimize-failed",
    };
  };

  const fail = (id: string, failure: UploadFailure) => {
    const entry = cell.entries[id];
    if (entry === undefined) return;
    dispatch(entry.projectId, { kind: "failed", id, reason: failure });
    entry.handlers.onFailed(failure, entry.file);
  };

  const succeed = (id: string, asset: AssetSummary) => {
    const entry = cell.entries[id];
    if (entry === undefined) return;
    dispatch(entry.projectId, { kind: "succeeded", id });
    forget(entry.projectId, id);
    const current = getSnapshot(entry.projectId);
    write(entry.projectId, {
      ...current,
      recentAssetIds: [...current.recentAssetIds, asset._id],
    });
    entry.handlers.onUploaded(asset, entry.file);
  };

  const run = async (entry: UploadEntry, id: string) => {
    const prepared = await prepare(entry.file);
    if (prepared.kind === "failed") {
      fail(id, prepared.failure);
      return;
    }
    dispatch(entry.projectId, { kind: "upload", id });
    try {
      const asset = await deps.upload({
        projectId: entry.projectId,
        file: prepared.file,
        onProgress: (progress) =>
          dispatch(entry.projectId, { kind: "progress", id, progress }),
      });
      succeed(id, asset);
    } catch (error) {
      fail(id, toUploadFailure(toAssetUploadError(error).reason));
    }
  };

  const pump = (projectId: string) => {
    selectUploadsToStart(getSnapshot(projectId).queue).forEach((id) => {
      const entry = cell.entries[id];
      if (entry === undefined) return;
      dispatch(projectId, {
        kind: entry.file.size > ASSET_MAX_BYTES ? "optimize" : "upload",
        id,
      });
      void run(entry, id).finally(() => pump(projectId));
    });
  };

  const enqueue = (
    projectId: string,
    files: readonly File[],
    handlers: UploadHandlers,
  ): UploadValidation => {
    const validation = validateUploadBatch(files, ASSET_UPLOAD_LIMITS);
    const uploads = [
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
    if (uploads.length === 0) return validation;
    cell.entries = {
      ...cell.entries,
      ...Object.fromEntries(
        uploads.map((upload) => [
          upload.id,
          { projectId, file: upload.file, handlers },
        ]),
      ),
    };
    const current = getSnapshot(projectId);
    write(projectId, {
      ...current,
      queue: uploadQueueReducer(current.queue, { kind: "enqueue", uploads }),
      previews: {
        ...current.previews,
        ...Object.fromEntries(
          uploads
            .filter((upload) => upload.failure === null)
            .map((upload) => [upload.id, deps.createPreview(upload.file)]),
        ),
      },
    });
    validation.rejected.forEach((rejected) =>
      handlers.onFailed(rejected.reason, rejected.file),
    );
    pump(projectId);
    return validation;
  };

  const retry = (projectId: string, id: string) => {
    dispatch(projectId, { kind: "retry", id });
    pump(projectId);
  };

  const dismiss = (projectId: string, id: string) => {
    dispatch(projectId, { kind: "dismiss", id });
    forget(projectId, id);
  };

  const clearRecent = (projectId: string, assetIds: readonly string[]) => {
    const current = getSnapshot(projectId);
    const recentAssetIds = current.recentAssetIds.filter(
      (assetId) => !assetIds.includes(assetId),
    );
    if (recentAssetIds.length === current.recentAssetIds.length) return;
    write(projectId, { ...current, recentAssetIds });
  };

  const subscribe = (listener: Listener) => {
    cell.listeners = [...cell.listeners, listener];
    return () => {
      cell.listeners = cell.listeners.filter(
        (candidate) => candidate !== listener,
      );
    };
  };

  return {
    subscribe,
    getSnapshot,
    getServerSnapshot: () => EMPTY_SNAPSHOT,
    enqueue,
    retry,
    dismiss,
    clearRecent,
  };
}

export const assetUploadsStore = createAssetUploadsStore({
  upload: uploadAsset,
  optimize: (file) =>
    optimizeImageFile({
      file,
      quality: OPTIMIZE_QUALITY,
      maxSizeBytes: ASSET_MAX_BYTES,
    }),
  canDecode: (file) =>
    optimizeImageFile({ file, quality: OPTIMIZE_QUALITY })
      .then(() => true)
      .catch(() => false),
  createPreview: (file) => URL.createObjectURL(file),
  revokePreview: (url) => URL.revokeObjectURL(url),
});
