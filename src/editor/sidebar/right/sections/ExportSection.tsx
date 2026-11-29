import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formats } from "../../../constants/formats";
import { useExportSelection } from "../../../hooks/useExportSelection";
import {
  DEFAULT_EXPORT_FORMAT,
  type ExportFormat,
} from "../../../utils/exportPlan";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SelectInput } from "../../primitives/SelectInput";

const EXPORT_FORMATS = [
  "LOW",
  "MEDIUM",
  "HIGH",
] as const satisfies readonly ExportFormat[];
const FORMAT_OPTIONS = EXPORT_FORMATS.map((format) => ({
  id: format,
  label: `${format.charAt(0)}${format.slice(1).toLowerCase()} · ${formats[format]}x`,
  value: format,
}));

export function ExportSection() {
  const [format, setFormat] = useState<ExportFormat>(DEFAULT_EXPORT_FORMAT);

  const exportSelection = useExportSelection();

  const handleExport = () => exportSelection.mutate(format);

  return (
    <PropertySection title="Export">
      <PropertyRow>
        <SelectInput
          aria-label="Export quality"
          value={format}
          options={FORMAT_OPTIONS}
          disabled={false}
          onChange={setFormat}
        />
        <Button
          type="button"
          variant="secondary"
          className="h-7 w-full text-xs"
          disabled={exportSelection.isPending}
          onClick={handleExport}
        >
          {exportSelection.isPending ? (
            <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
          ) : (
            <Download className="size-3.5" />
          )}
          {exportSelection.isPending ? "Exporting…" : "Export"}
        </Button>
      </PropertyRow>
    </PropertySection>
  );
}
