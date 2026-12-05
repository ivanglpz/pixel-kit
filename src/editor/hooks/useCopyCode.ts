import { track } from "@/analytics/client";
import type { CodeExportFormat, CodeExportScope } from "@/analytics/events";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { exportCurrentCode } from "../bridge/export-code";
import { useCore } from "../bridge/CoreContext";
import type { CodeExport } from "../core/code-export";
import { useAccountGate } from "./useAccountGate";

const FORMAT_LABELS: Readonly<Record<CodeExportFormat, string>> = {
  react: "React",
  html: "HTML",
};

export type CopyOutcome =
  | {
      readonly kind: "copied";
      readonly layers: number;
      readonly warnings: number;
    }
  | { readonly kind: "empty" }
  | { readonly kind: "clipboard" };

export async function copyCodeToClipboard(
  result: CodeExport | null,
  writeText: (text: string) => Promise<void>,
): Promise<CopyOutcome> {
  if (result === null) return { kind: "empty" };
  try {
    await writeText(result.code);
  } catch {
    return { kind: "clipboard" };
  }
  return {
    kind: "copied",
    layers: result.layerCount,
    warnings: result.warnings.length,
  };
}

export function useCopyCode(scope: CodeExportScope) {
  const t = useTranslations("editor.toasts");
  const core = useCore();
  const { runOrGate } = useAccountGate();

  const copy = async (format: CodeExportFormat) => {
    const outcome = await copyCodeToClipboard(
      exportCurrentCode(core, format, scope),
      (text) => navigator.clipboard.writeText(text),
    );
    if (outcome.kind === "empty") {
      track("code_export_failed", { format, scope, reason: "empty" });
      toast.error(t("codeNothing"));
      return;
    }
    if (outcome.kind === "clipboard") {
      track("code_export_failed", { format, scope, reason: "clipboard" });
      toast.error(t("codeCopyFailed"));
      return;
    }
    track("code_export_copied", { format, scope, layers: outcome.layers });
    toast.success(t("codeCopied", { format: FORMAT_LABELS[format] }), {
      description:
        outcome.warnings === 0
          ? undefined
          : t("codeCopiedWithWarnings", { count: outcome.warnings }),
    });
  };

  return (format: CodeExportFormat) => {
    track("code_export_clicked", { format, scope });
    runOrGate("export", () => void copy(format));
  };
}
