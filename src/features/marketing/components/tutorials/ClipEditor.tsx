import {
  centeredAt,
  CLIP_ICON_COMPONENTS,
  ClipCanvas,
  rectStyle,
  type ClipWorldProps,
} from "@/features/marketing/components/tutorials/ClipCanvas";
import { formats, iconsWithTools, TOOL_BUTTONS } from "@/editor/ui";
import { cn } from "@/lib/utils";
import {
  CLIP_ICONS,
  findLayer,
  iconCellPoint,
  resolveFill,
  STAGE,
  STAGE_PX,
  swatchPoint,
  SWATCHES,
  UI,
  variableOptionPoint,
  variableRowPoint,
  type ClipLayer,
  type ClipLayerKind,
  type ClipVariable,
  type EditorWorld,
} from "@/features/marketing/utils/clip-world";
import { useStageScale } from "@/features/marketing/hooks/useStageScale";
import { EXPORT_FILE } from "@/features/marketing/utils/clip-scripts";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  File,
  Hash,
  House,
  ImageIcon,
  Plus,
  Search,
  Trash2,
  Variable,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Fragment, type ReactNode } from "react";

const PANEL = "absolute border-edge bg-panel";
const FIELD =
  "absolute flex items-center gap-[0.4em] rounded-[0.35em] border border-edge bg-card px-[0.5em]";
const POPOVER =
  "absolute flex flex-col rounded-[0.5em] border border-edge bg-card p-[0.3em] shadow-lg";
const CARET = "inline-block h-[1em] w-[0.08em] animate-pulse bg-brand";

export function ClipAppBar({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");
  const tSettings = useTranslations("settings");

  return (
    <>
      <div
        className={cn(
          PANEL,
          "inset-x-0 top-0 flex items-center gap-[0.5em] border-b px-[0.8%] text-muted-foreground [&_svg]:size-[1.1em]",
        )}
        style={{ height: `${STAGE.appBar}%` }}
      >
        <House aria-hidden="true" />
        <span className="flex h-[70%] w-[15%] items-center gap-[0.5em] rounded-[0.4em] bg-selected px-[0.6em] font-medium text-foreground">
          <span className="size-[0.9em] shrink-0 rounded-[0.25em] bg-brand" />
          <span className="truncate">
            {world.screen === "settings" ? tSettings("title") : t("project")}
          </span>
        </span>
        <Plus aria-hidden="true" />
      </div>
      {world.screen === "editor" && (
        <span
          className="absolute flex items-center justify-center rounded-[0.35em] bg-brand font-medium text-on-brand"
          style={centeredAt(UI.share, 6, 5)}
        >
          {t("share")}
        </span>
      )}
      <span
        className="absolute rounded-full bg-brand-soft ring-2 ring-card"
        style={centeredAt(UI.avatar, 2.6, 4.2)}
      />
    </>
  );
}

const LAYER_TOOLS = {
  frame: "FRAME",
  text: "TEXT",
  image: "IMAGE",
  icon: "ICON",
  path: "DRAW",
} as const satisfies Readonly<
  Record<ClipLayerKind, keyof typeof iconsWithTools>
>;

const FIELD_REAL =
  "flex h-7 min-w-0 items-center gap-1.5 rounded-md bg-field px-2 text-xs text-text ring-1 ring-edge ring-inset";
const SECTION_REAL =
  "flex flex-col gap-2 border-b border-edge px-3 py-3 last:border-b-0";
const ICON_SLOT =
  "flex size-6 shrink-0 items-center justify-center rounded-md text-subtle [&_svg]:size-3.5";
const TAB_REAL =
  "relative inline-flex h-9 items-center px-2 text-xs font-medium text-subtle after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-text after:opacity-0";

const STAGE_FONT_PX = 14.72;
const PX_PER_X_PERCENT = STAGE_PX.width / 100;
const PX_PER_Y_PERCENT = STAGE_PX.height / 100;
const EXPORT_QUALITIES = {
  "1x": { level: "MEDIUM", scale: formats.MEDIUM },
  "2x": { level: "HIGH", scale: formats.HIGH },
} as const;

function variableName(world: EditorWorld, id: string | null): string | null {
  const variable = world.variables.find((entry) => entry.id === id) ?? null;
  return variable === null ? null : variable.name;
}

interface SwatchProps {
  readonly color: string;
}

function Swatch({ color }: SwatchProps) {
  return (
    <span
      className="size-4 shrink-0 rounded-sm ring-1 ring-edge ring-inset"
      style={{ backgroundColor: color }}
    />
  );
}

interface VariableGlyphProps {
  readonly variable: ClipVariable;
  readonly world: EditorWorld;
}

function VariableGlyph({ variable, world }: VariableGlyphProps) {
  return variable.kind === "color" ? (
    <Swatch color={variable.values[world.mode]} />
  ) : (
    <Hash aria-hidden="true" className="size-3.5 shrink-0 text-subtle" />
  );
}

interface SectionHeaderProps {
  readonly title: string;
  readonly isPlus: boolean;
}

function SectionHeader({ title, isPlus }: SectionHeaderProps) {
  return (
    <header className="flex h-8 shrink-0 items-center justify-between px-3">
      <h2 className="text-2xs font-medium text-subtle">{title}</h2>
      <span className={ICON_SLOT}>
        {isPlus ? <Plus aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
      </span>
    </header>
  );
}

function PagesSection() {
  const t = useTranslations("docs.clips.stage");
  const tEditor = useTranslations("editor");

  return (
    <section className="flex shrink-0 flex-col border-b border-edge">
      <SectionHeader title={tEditor("pages.title")} isPlus />
      <div className="flex flex-col px-2 pb-2">
        <span className="flex h-7 items-center gap-1.5 rounded-md bg-selected px-1.5 text-xs text-text">
          <File size={14} className="shrink-0 text-subtle" aria-hidden="true" />
          <span className="truncate">{t("pageName")}</span>
        </span>
      </div>
    </section>
  );
}

interface LayerRowProps {
  readonly layer: ClipLayer;
  readonly world: EditorWorld;
}

function LayerRow({ layer, world }: LayerRowProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <li
      className={cn(
        "flex h-7 w-full min-w-0 items-center overflow-hidden rounded-md pr-1 text-xs text-text",
        world.selection.includes(layer.id) && "bg-selected",
      )}
    >
      <span className="w-3.5 shrink-0" />
      <span className="size-4 shrink-0" />
      <span className="mr-1.5 flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
        {iconsWithTools[LAYER_TOOLS[layer.kind]]}
      </span>
      <span className="min-w-0 flex-1 truncate">
        {t(`layerNames.${layer.kind}`)}
      </span>
    </li>
  );
}

function LayersTab({ world }: ClipWorldProps) {
  const tEditor = useTranslations("editor");

  return (
    <>
      <PagesSection />
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <SectionHeader title={tEditor("layers.title")} isPlus={false} />
        <ul className="m-0 flex list-none flex-col px-2">
          {world.layers.map((layer) => (
            <LayerRow key={layer.id} layer={layer} world={world} />
          ))}
        </ul>
      </section>
    </>
  );
}

function ModeBar({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  const modes = [
    { id: "light", label: t("light") },
    { id: "dark", label: t("dark") },
  ] as const;

  return (
    <div className="mx-auto flex h-7 w-[148px] gap-0.5 rounded-md bg-field p-0.5">
      {modes.map((mode) => (
        <span
          key={mode.id}
          className={cn(
            "flex flex-1 items-center justify-center rounded-sm text-xs text-subtle",
            world.mode === mode.id && "bg-selected font-medium text-text",
          )}
        >
          {mode.label}
        </span>
      ))}
    </div>
  );
}

function VariableRow({ variable, world }: VariableGlyphProps) {
  return (
    <li className="flex h-7 items-center gap-2 rounded-md px-2 text-xs text-text">
      <VariableGlyph variable={variable} world={world} />
      <span className="min-w-0 flex-1 truncate">{variable.name}</span>
      <span className="max-w-[45%] shrink-0 truncate text-2xs text-subtle tabular-nums">
        {variable.values[world.mode]}
      </span>
    </li>
  );
}

interface DraftVariableProps {
  readonly world: EditorWorld;
  readonly draftRow: number;
  readonly name: string;
}

function DraftVariable({ world, draftRow, name }: DraftVariableProps) {
  return (
    <>
      <span
        className={cn("absolute", FIELD_REAL, "ring-brand")}
        style={centeredAt(variableRowPoint(draftRow), 16.5, 3.5)}
      >
        {name}
        {world.focus === "variable" && <span className={CARET} />}
      </span>
      {SWATCHES.map((color, index) => (
        <span
          key={color}
          className="absolute flex items-center justify-center"
          style={centeredAt(swatchPoint(index, draftRow + 1), 2.6, 3.5)}
        >
          <span
            className="size-5 rounded-full ring-2 ring-panel"
            style={{ backgroundColor: color }}
          />
        </span>
      ))}
    </>
  );
}

function VariablesTab({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 px-3 pt-2 pb-2">
        <span className={cn(FIELD_REAL, "text-faint")}>
          <Search className="size-3.5" aria-hidden="true" />
        </span>
        <ModeBar world={world} />
      </div>
      <div className="flex h-8 shrink-0 items-center justify-between pr-2 pl-1">
        <span className="flex h-6 items-center gap-1 px-2 text-2xs font-medium text-subtle">
          <ChevronDown className="size-3" aria-hidden="true" />
          {t("variables")}
          <span className="text-faint tabular-nums">
            {world.variables.length}
          </span>
        </span>
        <span className={ICON_SLOT}>
          <Plus aria-hidden="true" />
        </span>
      </div>
      <ul className="m-0 flex list-none flex-col px-1">
        {world.variables.map((variable) => (
          <VariableRow key={variable.id} variable={variable} world={world} />
        ))}
      </ul>
    </div>
  );
}

function LeftPanel({ world }: ClipWorldProps) {
  const tTabs = useTranslations("editor.sidebar.tabs");

  const tabs = [
    { id: "layers", label: tTabs("layers") },
    { id: "assets", label: tTabs("assets") },
    { id: "variables", label: tTabs("variables") },
  ] as const;

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden border-r border-edge bg-panel">
      <div className="flex h-9 shrink-0 items-stretch border-b border-edge px-1">
        {tabs.map((tab) => (
          <span
            key={tab.id}
            className={cn(
              TAB_REAL,
              world.sidebar === tab.id && "text-text after:opacity-100",
            )}
          >
            {tab.label}
          </span>
        ))}
      </div>
      {world.sidebar === "layers" ? (
        <LayersTab world={world} />
      ) : (
        <VariablesTab world={world} />
      )}
    </aside>
  );
}

function ToolColumn({ world }: ClipWorldProps) {
  return (
    <div className="flex h-full w-10 flex-col items-center gap-1 border-r border-edge bg-panel py-2">
      {TOOL_BUTTONS.map((button, index) => (
        <Fragment key={button.tool}>
          {index > 0 && TOOL_BUTTONS[index - 1]?.group !== button.group && (
            <span className="my-1 h-px w-5 bg-edge" />
          )}
          <span
            className={cn(
              "flex size-8 items-center justify-center rounded-md text-subtle [&_svg]:size-3.5",
              button.tool === world.tool && "bg-brand-soft text-brand",
            )}
          >
            {button.icon}
          </span>
        </Fragment>
      ))}
    </div>
  );
}

interface PropertyFieldProps {
  readonly label: string;
  readonly value: string;
}

function PropertyField({ label, value }: PropertyFieldProps) {
  return (
    <span className={FIELD_REAL}>
      <span className="w-3 shrink-0 text-faint">{label}</span>
      <span className="truncate">{value}</span>
    </span>
  );
}

interface PropertySectionProps {
  readonly title: string;
  readonly isBindable: boolean;
  readonly children: ReactNode;
}

function PropertySection({
  title,
  isBindable,
  children,
}: PropertySectionProps) {
  return (
    <section className={SECTION_REAL}>
      <header className="flex h-6 items-center justify-between">
        <h3 className="text-2xs font-medium text-subtle">{title}</h3>
        {isBindable && (
          <span className={ICON_SLOT}>
            <Variable aria-hidden="true" />
          </span>
        )}
      </header>
      {children}
    </section>
  );
}

interface BoundFieldProps {
  readonly world: EditorWorld;
  readonly variable: string | null;
  readonly fallback: string;
  readonly swatch: string | null;
}

function BoundField({ world, variable, fallback, swatch }: BoundFieldProps) {
  const name = variableName(world, variable);

  return (
    <span className={cn(FIELD_REAL, name !== null && "text-brand")}>
      {swatch !== null && <Swatch color={swatch} />}
      <span className="truncate">{name ?? fallback}</span>
    </span>
  );
}

const TWO_COLUMNS = "grid grid-cols-2 gap-2";

function PositionSection({ selected }: GeometryProps) {
  const t = useTranslations("editor.inspector");

  return (
    <PropertySection title={t("position")} isBindable={false}>
      <div className={TWO_COLUMNS}>
        <PropertyField
          label="X"
          value={String(Math.round(selected.x * PX_PER_X_PERCENT))}
        />
        <PropertyField
          label="Y"
          value={String(Math.round(selected.y * PX_PER_Y_PERCENT))}
        />
      </div>
      <div className={TWO_COLUMNS}>
        <PropertyField label="R" value={`${selected.rotation}°`} />
      </div>
    </PropertySection>
  );
}

function DimensionsSection({ selected }: GeometryProps) {
  const t = useTranslations("editor.inspector");
  const tStage = useTranslations("docs.clips.stage");

  return (
    <PropertySection title={t("dimensions")} isBindable={false}>
      <div className={TWO_COLUMNS}>
        <PropertyField
          label="W"
          value={String(Math.round(selected.w * PX_PER_X_PERCENT))}
        />
        <PropertyField
          label="H"
          value={String(Math.round(selected.h * PX_PER_Y_PERCENT))}
        />
      </div>
      {selected.isAutoLayout ? (
        <span className="flex h-7 items-center rounded-md bg-brand-soft px-2 text-xs font-medium text-brand">
          {tStage("autoLayout")}
        </span>
      ) : (
        <span className="h-7" />
      )}
    </PropertySection>
  );
}

function StyleSections({ world, selected }: SelectedLayerProps) {
  const t = useTranslations("editor.inspector");

  return (
    <>
      <PropertySection title={t("appearance")} isBindable>
        <div className={TWO_COLUMNS}>
          <PropertyField label="%" value="100" />
        </div>
        <div className={TWO_COLUMNS}>
          <BoundField
            world={world}
            variable={selected.radiusVar}
            fallback={String(selected.radius)}
            swatch={null}
          />
        </div>
      </PropertySection>
      <PropertySection title={t("fill")} isBindable>
        <div className={TWO_COLUMNS}>
          <BoundField
            world={world}
            variable={selected.fillVar}
            fallback={selected.fill}
            swatch={resolveFill(world, selected)}
          />
        </div>
      </PropertySection>
    </>
  );
}

function SelectedSections({ world, selected }: SelectedLayerProps) {
  return (
    <>
      <PositionSection selected={selected} />
      <DimensionsSection selected={selected} />
      <StyleSections world={world} selected={selected} />
    </>
  );
}

function ExportPanel({ world }: ClipWorldProps) {
  const t = useTranslations("editor.inspector");
  const { level, scale } = EXPORT_QUALITIES[world.exportScale];

  return (
    <section className={cn(SECTION_REAL, "mt-auto")}>
      <header className="flex h-6 items-center">
        <h3 className="text-2xs font-medium text-subtle">{t("export")}</h3>
      </header>
      <div className={TWO_COLUMNS}>
        <span className={cn(FIELD_REAL, "justify-between")}>
          <span className="truncate">
            {t("quality", { level: t(`qualities.${level}`), scale })}
          </span>
          <ChevronDown className="size-3.5 text-subtle" aria-hidden="true" />
        </span>
        <span className="flex h-7 items-center justify-center gap-1.5 rounded-md bg-brand px-2 text-xs font-medium text-on-brand">
          <Download className="size-3.5" aria-hidden="true" />
          {t("export")}
        </span>
      </div>
    </section>
  );
}

interface GeometryProps {
  readonly selected: ClipLayer;
}

interface SelectedLayerProps {
  readonly world: EditorWorld;
  readonly selected: ClipLayer;
}

function RightPanel({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");
  const [selectedId] = world.selection;
  const selected =
    world.selection.length === 1 && selectedId !== undefined
      ? findLayer(world, selectedId)
      : null;

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden border-l border-edge bg-panel">
      <header className="flex h-10 shrink-0 items-center gap-2 border-b border-edge px-3">
        <span className="flex size-4 shrink-0 items-center justify-center text-subtle [&_svg]:size-3.5">
          {selected === null ? (
            <File aria-hidden="true" />
          ) : (
            iconsWithTools[LAYER_TOOLS[selected.kind]]
          )}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-text">
          {selected === null ? t("pageName") : t(`layerNames.${selected.kind}`)}
        </span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {selected !== null && (
          <SelectedSections world={world} selected={selected} />
        )}
        <ExportPanel world={world} />
      </div>
    </aside>
  );
}

function VariablePopover({ world }: ClipWorldProps) {
  const isFill = world.popover === "fillVariables";
  const anchor = isFill ? UI.fillVariable : UI.radiusVariable;
  const options = world.variables.filter((variable) =>
    isFill ? variable.kind === "color" : variable.kind === "number",
  );

  return (
    <>
      <div
        className={POPOVER}
        style={rectStyle({
          x: 80.9,
          y: anchor.y + 3,
          w: 18.1,
          h: options.length * 5 + 1,
        })}
      />
      {options.map((variable, index) => (
        <span
          key={variable.id}
          className="absolute flex items-center gap-2 rounded-md px-2 text-xs text-text"
          style={centeredAt(variableOptionPoint(anchor, index), 17, 4.4)}
        >
          <VariableGlyph variable={variable} world={world} />
          {variable.name}
        </span>
      ))}
    </>
  );
}

function ScalePopover({ world }: ClipWorldProps) {
  const t = useTranslations("editor.inspector");

  return (
    <div
      className={POPOVER}
      style={rectStyle({ x: 80.9, y: 86.5, w: 8.75, h: 8.5 })}
    >
      {(["1x", "2x"] as const).map((key) => (
        <span
          key={key}
          className={cn(
            "flex flex-1 items-center rounded-sm px-2 text-xs",
            key === world.exportScale ? "bg-selected text-text" : "text-subtle",
          )}
        >
          {t("quality", {
            level: t(`qualities.${EXPORT_QUALITIES[key].level}`),
            scale: EXPORT_QUALITIES[key].scale,
          })}
        </span>
      ))}
    </div>
  );
}

function IconPopover({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  const icons = CLIP_ICONS.filter((icon) => icon.includes(world.iconQuery));

  return (
    <>
      <div
        className={POPOVER}
        style={rectStyle({ x: 22.5, y: 9.5, w: 26, h: 34 })}
      />
      <span
        className={cn(FIELD, world.focus === "search" && "border-brand")}
        style={centeredAt(UI.iconSearch, 23, 5)}
      >
        <Search
          className="size-[1em] text-muted-foreground"
          aria-hidden="true"
        />
        {world.iconQuery === "" ? (
          <span className="text-muted-foreground">{t("searchIcons")}</span>
        ) : (
          <span className="text-foreground">{world.iconQuery}</span>
        )}
        {world.focus === "search" && <span className={CARET} />}
      </span>
      {icons.map((icon, index) => {
        const Icon = CLIP_ICON_COMPONENTS[icon];
        return (
          <span
            key={icon}
            className="absolute flex items-center justify-center rounded-[0.35em] bg-muted text-foreground"
            style={centeredAt(iconCellPoint(index), 4.6, 6)}
          >
            <Icon className="size-[1.3em]" aria-hidden="true" />
          </span>
        );
      })}
    </>
  );
}

function CopyLinkButton({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <span
      className={cn(
        "absolute flex items-center justify-center gap-[0.4em] rounded-[0.35em] border font-medium",
        world.copied === "link"
          ? "border-brand text-brand"
          : "border-edge text-foreground",
      )}
      style={centeredAt(UI.copyLink, 12, 5.4)}
    >
      {world.copied === "link" ? (
        <Check className="size-[1em]" aria-hidden="true" />
      ) : (
        <Copy className="size-[1em]" aria-hidden="true" />
      )}
      {world.copied === "link" ? t("copied") : t("copyLink")}
    </span>
  );
}

function ShareDialog({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <>
      <div className="absolute inset-0 bg-black/30" />
      <div
        className="absolute rounded-[0.7em] border border-edge bg-card shadow-2xl"
        style={rectStyle({ x: 31, y: 26, w: 40, h: 36 })}
      />
      <span
        className="absolute font-semibold text-foreground"
        style={rectStyle({ x: 34, y: 30, w: 30, h: 5 })}
      >
        {t("share")}
      </span>
      <span
        className="absolute flex flex-col justify-center"
        style={rectStyle({ x: 34, y: 39, w: 24, h: 8 })}
      >
        <span className="font-medium text-foreground">{t("public")}</span>
        <span className="text-muted-foreground">{t("publicHint")}</span>
      </span>
      <span
        className={cn(
          "absolute flex items-center rounded-full p-[0.2em] transition-colors",
          world.isPublic ? "justify-end bg-brand" : "justify-start bg-muted",
        )}
        style={centeredAt(UI.publicSwitch, 4, 4)}
      >
        <span className="aspect-square h-full rounded-full bg-white shadow" />
      </span>
      {world.isPublic && <CopyLinkButton world={world} />}
    </>
  );
}

function ProfilePopover() {
  const tSettings = useTranslations("settings");

  return (
    <div
      className={cn(POPOVER, "justify-end")}
      style={rectStyle({ x: 83, y: 8.5, w: 16, h: 10 })}
    >
      <span className="flex h-[45%] items-center rounded-[0.3em] bg-muted px-[0.5em] text-foreground">
        {tSettings("title")}
      </span>
    </div>
  );
}

export function ClipToast({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  if (world.toast === "none") return null;
  return (
    <span className="absolute bottom-[5%] left-1/2 flex -translate-x-1/2 items-center gap-[0.5em] rounded-[0.5em] bg-foreground px-[0.9em] py-[0.5em] text-background shadow-lg">
      <Check className="size-[1em]" aria-hidden="true" />
      {world.toast === "exported"
        ? t("downloaded", { file: EXPORT_FILE })
        : t("remixed")}
    </span>
  );
}

function EditorOverlays({ world }: ClipWorldProps) {
  return (
    <>
      {world.sidebar === "variables" && world.draftVariable !== null && (
        <DraftVariable
          world={world}
          draftRow={world.variables.length}
          name={world.draftVariable}
        />
      )}
      {(world.popover === "fillVariables" ||
        world.popover === "radiusVariables") && (
        <VariablePopover world={world} />
      )}
      {world.popover === "scale" && <ScalePopover world={world} />}
      {world.popover === "icons" && <IconPopover world={world} />}
      {world.popover === "profile" && <ProfilePopover />}
      {world.isShareOpen && <ShareDialog world={world} />}
      {world.file !== null && (
        <span
          className="absolute flex items-center justify-center rounded-[0.4em] bg-brand text-on-brand shadow-xl"
          style={centeredAt(world.file, 7, 11)}
        >
          <ImageIcon className="size-[1.6em]" aria-hidden="true" />
        </span>
      )}
    </>
  );
}

export function ClipEditor({ world }: ClipWorldProps) {
  const { ref, scale } = useStageScale(STAGE_PX.width);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <div
        className="absolute top-0 left-0 origin-top-left leading-tight"
        style={{
          width: STAGE_PX.width,
          height: STAGE_PX.height,
          fontSize: STAGE_FONT_PX,
          transform: `scale(${scale})`,
        }}
      >
        <ClipCanvas world={world} />
        <ClipAppBar world={world} />
        <div
          className="absolute inset-x-0 bottom-0 grid grid-cols-[240px_40px_minmax(0,1fr)_256px]"
          style={{ top: `${STAGE.appBar}%` }}
        >
          <LeftPanel world={world} />
          <ToolColumn world={world} />
          <div />
          <RightPanel world={world} />
        </div>
        <EditorOverlays world={world} />
        <ClipToast world={world} />
      </div>
    </div>
  );
}
