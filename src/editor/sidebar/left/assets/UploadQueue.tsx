/* eslint-disable @next/next/no-img-element -- previews are local object URLs, which next/image can't optimize */
import { IconButton } from "@/components/ui/icon-button";
import { summarizeUploadQueue } from "@/features/assets";
import type {
  AssetUploadsSnapshot,
  UploadQueueItem,
  UploadQueueSummary,
} from "@/features/assets";
import { AlertCircle, RotateCw, X } from "lucide-react";
import { useTranslations } from "next-intl";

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

type FailedUploadStatus = Extract<
  UploadQueueItem["status"],
  { readonly kind: "failed" }
>;

function UploadRowStatus({ item, onRetry, onDismiss }: UploadRowProps) {
  const t = useTranslations("assets.uploads");
  const { status, file } = item;

  if (status.kind === "waiting") {
    return <span className="text-2xs text-faint">{t("waiting")}</span>;
  }
  if (status.kind === "optimizing") return <UploadOptimizing />;
  if (status.kind === "uploading") {
    return <UploadProgress name={file.name} progress={status.progress} />;
  }
  return (
    <UploadFailed
      item={item}
      reason={status.reason}
      onRetry={onRetry}
      onDismiss={onDismiss}
    />
  );
}

function UploadOptimizing() {
  const t = useTranslations("assets.uploads");

  return (
    <span className="flex items-center gap-1.5 text-2xs text-subtle">
      {t("optimizing")}
      <span
        aria-hidden="true"
        className="h-1 w-8 animate-pulse rounded-full bg-brand/60 motion-reduce:animate-none"
      />
    </span>
  );
}

function UploadProgress({
  name,
  progress,
}: {
  readonly name: string;
  readonly progress: number;
}) {
  const t = useTranslations("assets.uploads");

  return (
    <div
      role="progressbar"
      aria-label={t("uploadingFile", { name })}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      aria-valuetext={`${progress}%`}
      className="h-1 w-16 overflow-hidden rounded-full bg-field"
    >
      <div
        className="h-full rounded-full bg-brand"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

function UploadFailed({
  item,
  reason,
  onRetry,
  onDismiss,
}: Omit<UploadRowProps, "previewUrl"> & {
  readonly reason: FailedUploadStatus["reason"];
}) {
  const t = useTranslations("assets.uploads");
  const { file } = item;

  return (
    <span className="flex items-center gap-0.5">
      <AlertCircle aria-hidden="true" className="size-3.5 text-destructive" />
      <span className="text-2xs text-destructive">{t("failed")}</span>
      <span className="sr-only">{t(`failures.${reason}`)}</span>
      {reason !== "unsupported-type" && (
        <IconButton
          aria-label={t("retryFile", { name: file.name })}
          size="icon-xs"
          onClick={() => onRetry(item.id)}
        >
          <RotateCw aria-hidden="true" />
        </IconButton>
      )}
      <IconButton
        aria-label={t("dismissFile", { name: file.name })}
        size="icon-xs"
        onClick={() => onDismiss(item.id)}
      >
        <X aria-hidden="true" />
      </IconButton>
    </span>
  );
}

function UploadRow(props: UploadRowProps) {
  const t = useTranslations("assets.uploads");
  const { item, previewUrl } = props;
  const title =
    item.status.kind === "failed"
      ? t("fileFailed", {
          name: item.file.name,
          reason: t(`failures.${item.status.reason}`),
        })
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
  const t = useTranslations("assets.uploads");
  const { items } = uploads.queue;
  const summary: UploadQueueSummary = summarizeUploadQueue(uploads.queue);
  const heading =
    summary.kind === "failed"
      ? t("queueFailed", { count: summary.count })
      : t("queueUploading", {
          current: summary.current,
          total: summary.total,
        });
  if (items.length === 0) return null;
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label={t("label")}
      className="flex shrink-0 flex-col border-y border-edge py-1"
    >
      <h3 className="px-2 py-1 text-2xs font-medium text-subtle tabular-nums">
        {heading}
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
