/* eslint-disable @next/next/no-img-element -- previews are local object URLs, which next/image can't optimize */
import { IconButton } from "@/components/ui/icon-button";
import type { AssetUploadsSnapshot } from "@/stores/assetUploads";
import {
  countUploadsInProgress,
  UPLOAD_FAILURE_MESSAGES,
  type UploadQueueItem,
} from "@/utils/assetUploads";
import { AlertCircle, RotateCw, X } from "lucide-react";

interface UploadQueueProps {
  readonly uploads: AssetUploadsSnapshot;
  readonly onRetry: (uploadId: string) => void;
  readonly onDismiss: (uploadId: string) => void;
}

interface UploadRowProps {
  readonly item: UploadQueueItem;
  readonly previewUrl: string | null;
  readonly onRetry: (uploadId: string) => void;
  readonly onDismiss: (uploadId: string) => void;
}

function queueTitle(items: readonly UploadQueueItem[]): string {
  const inProgress = countUploadsInProgress({ items });
  const failed = items.length - inProgress;
  if (inProgress === 0) {
    return `${failed} ${failed === 1 ? "upload" : "uploads"} failed`;
  }
  return `Uploading ${inProgress} ${inProgress === 1 ? "image" : "images"}`;
}

function UploadRowStatus({ item, onRetry, onDismiss }: UploadRowProps) {
  const { status, file } = item;
  if (status.kind === "waiting") {
    return <span className="text-2xs text-faint">Waiting</span>;
  }
  if (status.kind === "optimizing") {
    return (
      <span className="flex items-center gap-1.5 text-2xs text-subtle">
        Optimizing...
        <span
          aria-hidden="true"
          className="h-1 w-8 animate-pulse rounded-full bg-brand/60 motion-reduce:animate-none"
        />
      </span>
    );
  }
  if (status.kind === "uploading") {
    return (
      <div
        role="progressbar"
        aria-label={`Uploading ${file.name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={status.progress}
        aria-valuetext={`${status.progress}%`}
        className="h-1 w-16 overflow-hidden rounded-full bg-field"
      >
        <div
          className="h-full rounded-full bg-brand"
          style={{ width: `${status.progress}%` }}
        />
      </div>
    );
  }
  return (
    <span className="flex items-center gap-0.5">
      <AlertCircle aria-hidden="true" className="size-3.5 text-destructive" />
      <span className="text-2xs text-destructive">Failed</span>
      <span className="sr-only">{UPLOAD_FAILURE_MESSAGES[status.reason]}</span>
      {status.reason !== "unsupported-type" && (
        <IconButton
          aria-label={`Retry upload of ${file.name}`}
          size="icon-xs"
          onClick={() => onRetry(item.id)}
        >
          <RotateCw aria-hidden="true" />
        </IconButton>
      )}
      <IconButton
        aria-label={`Dismiss ${file.name}`}
        size="icon-xs"
        onClick={() => onDismiss(item.id)}
      >
        <X aria-hidden="true" />
      </IconButton>
    </span>
  );
}

function UploadRow(props: UploadRowProps) {
  const { item, previewUrl } = props;
  const title =
    item.status.kind === "failed"
      ? `${item.file.name}: ${UPLOAD_FAILURE_MESSAGES[item.status.reason]}`
      : item.file.name;
  return (
    <li title={title} className="flex h-8 items-center gap-2 px-2">
      {previewUrl === null ? (
        <span
          aria-hidden="true"
          className="size-6 shrink-0 rounded-sm bg-field"
        />
      ) : (
        <img
          src={previewUrl}
          alt=""
          className="size-6 shrink-0 rounded-sm bg-field object-cover"
        />
      )}
      <span className="min-w-0 flex-1 truncate text-2xs text-text">
        {item.file.name}
      </span>
      <UploadRowStatus {...props} />
    </li>
  );
}

export function UploadQueue({ uploads, onRetry, onDismiss }: UploadQueueProps) {
  const { items } = uploads.queue;
  if (items.length === 0) return null;
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Uploads"
      className="flex shrink-0 flex-col border-y border-edge py-1"
    >
      <h3 className="px-2 py-1 text-2xs font-medium text-subtle tabular-nums">
        {queueTitle(items)}
      </h3>
      <ul className="flex max-h-40 flex-col overflow-y-auto">
        {items.map((item) => (
          <UploadRow
            key={item.id}
            item={item}
            previewUrl={uploads.previews[item.id] ?? null}
            onRetry={onRetry}
            onDismiss={onDismiss}
          />
        ))}
      </ul>
    </section>
  );
}
