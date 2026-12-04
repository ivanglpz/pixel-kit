import { cn } from "@/lib/utils";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowRight,
  Download,
  Type,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { MockField, MockSection, MockSelect } from "./MockPrimitives";
import { useCatalogFontStyle } from "@/features/marketing/hooks/useCatalogFontStyle";

interface MockInspectorHeaderProps {
  readonly name: string;
  readonly icon: ReactNode;
}

interface MockTypographySectionProps {
  readonly family: string;
  readonly weight: string;
  readonly size: string;
}

interface MockFillSectionProps {
  readonly hex: string;
  readonly variable: string;
}

interface MockLayoutSectionProps {
  readonly gap: string;
  readonly padding: string;
}

interface MockPositionSectionProps {
  readonly x?: string;
  readonly y?: string;
}

interface MockDimensionsSectionProps {
  readonly w?: string;
  readonly h?: string;
}

const ALIGN_CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

const ACTIVE_ALIGN_CELL = 3;

export function MockInspectorHeader({ name, icon }: MockInspectorHeaderProps) {
  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-3 [&_svg]:size-3.5">
      {icon}
      <span className="truncate text-xs font-medium">{name}</span>
    </div>
  );
}

export function MockPositionSection({
  x = "48",
  y = "96",
}: MockPositionSectionProps) {
  const t = useTranslations("editorMock");

  return (
    <MockSection title={t("position")}>
      <div className="grid grid-cols-2 gap-2">
        <MockField label="X" value={x} />
        <MockField label="Y" value={y} />
      </div>
    </MockSection>
  );
}

export function MockDimensionsSection({
  w = "420",
  h = "96",
}: MockDimensionsSectionProps) {
  const t = useTranslations("editorMock");

  return (
    <MockSection title={t("dimensions")}>
      <div className="grid grid-cols-2 gap-2">
        <MockField label="W" value={w} />
        <MockField label="H" value={h} />
      </div>
    </MockSection>
  );
}

export function MockTypographySection({
  family,
  weight,
  size,
}: MockTypographySectionProps) {
  const t = useTranslations("editorMock");
  const font = useCatalogFontStyle(family, 0.75);

  return (
    <MockSection title={t("typography")}>
      <MockSelect value={family} style={font.style} />
      <div className="grid grid-cols-2 gap-2">
        <MockSelect value={weight} />
        <MockField label={<Type />} value={size} />
      </div>
      <div className="grid grid-cols-3 gap-1 rounded-md bg-field p-0.5 text-subtle">
        <span className="flex h-6 items-center justify-center rounded-sm bg-panel text-text shadow-sm">
          <AlignLeft className="size-3.5" />
        </span>
        <span className="flex h-6 items-center justify-center">
          <AlignCenter className="size-3.5" />
        </span>
        <span className="flex h-6 items-center justify-center">
          <AlignRight className="size-3.5" />
        </span>
      </div>
    </MockSection>
  );
}

export function MockFillSection({ hex, variable }: MockFillSectionProps) {
  const t = useTranslations("editorMock");

  return (
    <MockSection title={t("fill")}>
      <span className="flex h-7 items-center gap-2 rounded-md bg-field px-1.5 text-xs">
        <span
          className="size-4 shrink-0 rounded-sm border border-edge"
          style={{ backgroundColor: hex }}
        />
        <span className="min-w-0 flex-1 truncate">{variable}</span>
        <span className="text-2xs text-faint">100%</span>
      </span>
    </MockSection>
  );
}

export function MockLayoutSection({ gap, padding }: MockLayoutSectionProps) {
  const t = useTranslations("editorMock");

  return (
    <MockSection title={t("layout")}>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-1 rounded-md bg-field p-0.5 text-subtle">
            <span className="flex h-6 items-center justify-center rounded-sm bg-panel text-text shadow-sm">
              <ArrowRight className="size-3.5" />
            </span>
            <span className="flex h-6 items-center justify-center">
              <ArrowDown className="size-3.5" />
            </span>
          </div>
          <MockField label={t("gap").slice(0, 1)} value={gap} />
          <MockField label={t("padding").slice(0, 1)} value={padding} />
        </div>
        <div className="grid size-[5.5rem] grid-cols-3 place-items-center rounded-md bg-field p-1">
          {ALIGN_CELLS.map((cell) => (
            <span
              key={cell}
              className={cn(
                "size-1.5 rounded-full bg-faint/50",
                cell === ACTIVE_ALIGN_CELL && "size-3 rounded-sm bg-brand",
              )}
            />
          ))}
        </div>
      </div>
    </MockSection>
  );
}

export function MockExportSection() {
  const t = useTranslations("editorMock");

  return (
    <MockSection title={t("export")}>
      <MockSelect value={t("exportQuality")} />
      <span className="flex h-7 items-center justify-center gap-1.5 rounded-md border border-edge text-xs font-medium">
        <Download className="size-3.5" />
        {t("export")}
      </span>
    </MockSection>
  );
}
