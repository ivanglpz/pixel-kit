import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formats } from "../../../constants/formats";
import { useAccountGate } from "../../../hooks/useAccountGate";
import { useExportSelection } from "../../../hooks/useExportSelection";
import {
  DEFAULT_EXPORT_FORMAT,
  type ExportFormat,
} from "../../../utils/exportPlan";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SelectInput } from "../../primitives/SelectInput";
import { useTranslations } from "next-intl";

const EXPORT_FORMATS = [
  "LOW",
  "MEDIUM",
  "HIGH",
] as const satisfies readonly ExportFormat[];

export function ExportSection() {
  const t = useTranslations("editor.inspector");
  const [format, setFormat] = useState<ExportFormat>(DEFAULT_EXPORT_FORMAT);
  const exportSelection = useExportSelection();
  const { runOrGate } = useAccountGate();

  const formatOptions = EXPORT_FORMATS.map((option) => ({
    id: option,
    label: t("quality", {
      level: t(`qualities.${option}`),
      scale: formats[option],
    }),
    value: option,
  }));

  return (
    <PropertySection title={t("export")}>
      <PropertyRow>
        <SelectInput
          aria-label={t("exportQuality")}
          value={format}
          options={formatOptions}
          disabled={false}
          onChange={setFormat}
        />
        <ExportButton
          isPending={exportSelection.isPending}
          onExport={() =>
            runOrGate("export", () => exportSelection.mutate(format))
          }
        />
      </PropertyRow>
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
