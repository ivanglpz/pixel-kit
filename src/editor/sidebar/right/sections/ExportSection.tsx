import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAccountGate } from "../../../hooks/useAccountGate";
import { useExportSelection } from "../../../hooks/useExportSelection";
import { PropertySection } from "../../primitives/PropertySection";
import { CodeExportButtons } from "./CodeExportButtons";
import { useTranslations } from "next-intl";

export function ExportSection() {
  const t = useTranslations("editor.inspector");
  const exportSelection = useExportSelection();
  const { runOrGate } = useAccountGate();

  return (
    <PropertySection title={t("export")}>
      <div className="flex flex-col gap-2">
        <ExportButton
          isPending={exportSelection.isPending}
          onExport={() => runOrGate("export", () => exportSelection.mutate())}
        />
        <CodeExportButtons scope="selection" />
      </div>
    </PropertySection>
  );
}

function ExportButton({
  isPending,
  onExport,
}: {
  readonly isPending: boolean;
  readonly onExport: () => void;
}) {
  const t = useTranslations("editor.inspector");

  return (
    <Button
      type="button"
      variant="secondary"
      className="h-7 w-full text-xs"
      disabled={isPending}
      onClick={onExport}
    >
      {isPending ? (
        <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
      ) : (
        <Download className="size-3.5" />
      )}
      {isPending ? t("exporting") : t("export")}
    </Button>
  );
}
