import { useMutation } from "@tanstack/react-query";
import posthog from "posthog-js";
import { toast } from "sonner";
import { useCore } from "../bridge/CoreContext";
import { rasterizeActive } from "../canvas/activeRenderer";
import { planExport, type ExportFormat } from "../utils/exportPlan";
import { useTranslations } from "next-intl";

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = fileName;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function useExportSelection() {
  const t = useTranslations("editor.toasts");
  const core = useCore();

  return useMutation({
    mutationFn: async (format: ExportFormat) => {
      const jobs = planExport(core.getSnapshot().selectedIds, format);
      if (jobs.length === 0) throw new Error("There is nothing to export");
      await jobs.reduce(
        (previous, job) =>
          previous.then(async () => {
            const blob = await rasterizeActive(core, job.request);
            downloadBlob(blob, job.fileName);
          }),
        Promise.resolve(),
      );
      return jobs.length;
    },
    onSuccess: (count, format) => {
      posthog.capture("editor_exported", { format, item_count: count });
      toast.success(t("exported", { count }));
    },
    onError: () => toast.error(t("exportFailed")),
  });
}
