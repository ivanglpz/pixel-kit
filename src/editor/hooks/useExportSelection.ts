import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCore } from "../bridge/CoreContext";
import { rasterizeActive } from "../canvas/activeRenderer";
import { planExport, type ExportFormat } from "../utils/exportPlan";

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
    onSuccess: (count) =>
      toast.success(
        count === 1 ? "Image exported" : `${count} images exported`,
      ),
    onError: () => toast.error("The selection couldn't be exported"),
  });
}
