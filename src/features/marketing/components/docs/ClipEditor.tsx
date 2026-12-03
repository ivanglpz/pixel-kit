import {
  centeredAt,
  CLIP_ICON_COMPONENTS,
  ClipCanvas,
  rectStyle,
  type ClipWorldProps,
} from "@/features/marketing/components/docs/ClipCanvas";
import { iconsWithTools, TOOL_BUTTONS } from "@/editor/ui";
import { cn } from "@/lib/utils";
import {
  CLIP_ICONS,
  findLayer,
  iconCellPoint,
  resolveFill,
  STAGE,
  swatchPoint,
  SWATCHES,
  toolPoint,
  UI,
  variableOptionPoint,
  variableRowPoint,
  type ClipLayer,
  type ClipLayerKind,
  type ClipVariable,
  type EditorWorld,
} from "@/features/marketing/utils/clip-world";
import { EXPORT_FILE } from "@/features/marketing/utils/clip-scripts";
import {
  Check,
  ChevronDown,
  Copy,
  File,
  Hexagon,
  House,
  ImageIcon,
  Plus,
  Search,
} from "lucide-react";
import { useTranslations } from "next-intl";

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

function Toolbar({ world }: ClipWorldProps) {
  return (
    <>
      <div
        className={cn(PANEL, "bottom-0 border-r")}
        style={{
          top: `${STAGE.appBar}%`,
          left: `${STAGE.sidebarRight}%`,
          width: `${STAGE.toolbarRight - STAGE.sidebarRight}%`,
        }}
      />
      {TOOL_BUTTONS.map((button, index) => (
        <span
          key={button.tool}
          className={cn(
            "absolute flex items-center justify-center rounded-[0.35em] [&_svg]:size-[1.2em]",
            button.tool === world.tool
              ? "bg-selected text-foreground"
              : "text-muted-foreground",
          )}
          style={centeredAt(toolPoint(index), 3.2, 5.2)}
        >
          {button.icon}
        </span>
      ))}
    </>
  );
}

interface SwatchProps {
  readonly color: string;
}

function Swatch({ color }: SwatchProps) {
  return (
    <span
      className="size-[1em] shrink-0 rounded-full border border-edge"
      style={{ backgroundColor: color }}
    />
  );
}

interface VariableProps {
  readonly variable: ClipVariable;
  readonly world: EditorWorld;
}

function VariableValue({ variable, world }: VariableProps) {
  return variable.kind === "color" ? (
    <Swatch color={variable.values[world.mode]} />
  ) : (
    <Hexagon className="size-[1em] shrink-0 text-muted-foreground" />
  );
}

interface SectionTitleProps {
  readonly label: string;
  readonly y: number;
}

function SectionTitle({ label, y }: SectionTitleProps) {
  return (
    <>
      <span
        className="absolute flex items-center font-medium text-foreground"
        style={rectStyle({ x: 1.2, y: y - 2, w: 12, h: 4 })}
      >
        {label}
      </span>
      <span
        className="absolute flex items-center justify-center text-muted-foreground"
        style={centeredAt({ x: UI.newVariable.x, y }, 2.2, 3.6)}
      >
        <Plus className="size-[1em]" aria-hidden="true" />
      </span>
    </>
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
        className={cn(FIELD, "border-brand")}
        style={centeredAt(variableRowPoint(draftRow), 14, 4.6)}
      >
        {name}
        {world.focus === "variable" && <span className={CARET} />}
      </span>
      {SWATCHES.map((color, index) => (
        <span
          key={color}
          className="absolute flex items-center justify-center"
          style={centeredAt(swatchPoint(index, draftRow + 1), 2.6, 4.2)}
        >
          <span
            className="size-[1.3em] rounded-full ring-2 ring-card"
            style={{ backgroundColor: color }}
          />
        </span>
      ))}
    </>
  );
}

function VariablesList({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  const draftRow = world.variables.length;

  return (
    <>
      <SectionTitle label={t("variables")} y={UI.newVariable.y} />
      {world.variables.map((variable, index) => (
        <span
          key={variable.id}
          className="absolute flex items-center gap-[0.5em] text-foreground"
          style={centeredAt(variableRowPoint(index), 14, 4.6)}
        >
          <VariableValue variable={variable} world={world} />
          <span className="truncate">{variable.name}</span>
          <span className="ml-auto truncate text-muted-foreground">
            {variable.values[world.mode]}
          </span>
        </span>
      ))}
      {world.draftVariable !== null && (
        <DraftVariable
          world={world}
          draftRow={draftRow}
          name={world.draftVariable}
        />
      )}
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

const PAGES_TITLE_Y = 19;
const PAGE_ROW_Y = 24;
const LAYERS_TITLE_Y = 31;
const LAYER_ROWS_TOP = 34;

interface LayerRowProps {
  readonly layer: ClipLayer;
  readonly index: number;
  readonly world: EditorWorld;
}

function LayerRow({ layer, index, world }: LayerRowProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <span
      className={cn(
        "absolute flex items-center gap-[0.5em] rounded-[0.35em] px-[0.6em] [&_svg]:size-[1em]",
        world.selection.includes(layer.id)
          ? "bg-selected text-foreground"
          : "text-muted-foreground",
      )}
      style={rectStyle({
        x: 1,
        y: LAYER_ROWS_TOP + index * 5,
        w: 15,
        h: 4.4,
      })}
    >
      {iconsWithTools[LAYER_TOOLS[layer.kind]]}
      <span className="truncate text-foreground">
        {t(`layerNames.${layer.kind}`)}
      </span>
      <span className="ml-auto">
        <Swatch color={resolveFill(world, layer)} />
      </span>
    </span>
  );
}

function LayersList({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");
  const tEditor = useTranslations("editor");

  return (
    <>
      <SectionTitle label={tEditor("pages.title")} y={PAGES_TITLE_Y} />
      <span
        className="absolute flex items-center gap-[0.5em] rounded-[0.35em] bg-selected px-[0.6em] text-foreground"
        style={centeredAt({ x: 8.5, y: PAGE_ROW_Y }, 15, 4.4)}
      >
        <File className="size-[1em] text-muted-foreground" aria-hidden="true" />
        {t("pageName")}
      </span>
      <div
        className="absolute inset-x-0 border-t border-edge"
        style={{ top: `${PAGE_ROW_Y + 3.5}%`, width: `${STAGE.sidebarRight}%` }}
      />
      <span
        className="absolute flex items-center font-medium text-foreground"
        style={rectStyle({ x: 1.2, y: LAYERS_TITLE_Y - 2, w: 12, h: 4 })}
      >
        {tEditor("layers.title")}
      </span>
      {world.layers.map((layer, index) => (
        <LayerRow key={layer.id} layer={layer} index={index} world={world} />
      ))}
    </>
  );
}

function SidebarTabs({ world }: ClipWorldProps) {
  const tTabs = useTranslations("editor.sidebar.tabs");

  const tabs = [
    { id: "layers", point: UI.sidebarLayers, label: tTabs("layers") },
    { id: "assets", point: UI.sidebarAssets, label: tTabs("assets") },
    { id: "variables", point: UI.sidebarVariables, label: tTabs("variables") },
  ] as const;

  return (
    <>
      {tabs.map((tab) => (
        <span
          key={tab.id}
          className={cn(
            "absolute flex items-center justify-center text-[0.9em] font-medium whitespace-nowrap",
            world.sidebar === tab.id
              ? "text-foreground after:absolute after:inset-x-[15%] after:bottom-0 after:h-[0.15em] after:rounded-full after:bg-foreground"
              : "text-muted-foreground",
          )}
          style={rectStyle({
            x: tab.point.x - 2.65,
            y: STAGE.appBar,
            w: 5.3,
            h: STAGE.tabsBottom - STAGE.appBar,
          })}
        >
          {tab.label}
        </span>
      ))}
    </>
  );
}

function ModeButtons({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  const modes = [
    { id: "light", point: UI.modeLight, label: t("light") },
    { id: "dark", point: UI.modeDark, label: t("dark") },
  ] as const;

  return (
    <>
      {modes.map((mode) => (
        <span
          key={mode.id}
          className={cn(
            "absolute flex items-center justify-center rounded-[0.35em] border",
            world.mode === mode.id
              ? "border-brand bg-brand/10 font-medium text-brand"
              : "border-edge text-muted-foreground",
          )}
          style={centeredAt(mode.point, 7.2, 5)}
        >
          {mode.label}
        </span>
      ))}
    </>
  );
}

function Sidebar({ world }: ClipWorldProps) {
  return (
    <>
      <div
        className={cn(PANEL, "bottom-0 left-0 border-r")}
        style={{
          top: `${STAGE.appBar}%`,
          width: `${STAGE.sidebarRight}%`,
        }}
      />
      <div
        className="absolute left-0 border-t border-edge"
        style={{
          top: `${STAGE.tabsBottom}%`,
          width: `${STAGE.sidebarRight}%`,
        }}
      />
      <SidebarTabs world={world} />
      {world.sidebar === "layers" ? (
        <LayersList world={world} />
      ) : (
        <VariablesList world={world} />
      )}
      <ModeButtons world={world} />
    </>
  );
}

function variableName(world: EditorWorld, id: string | null): string | null {
  const variable = world.variables.find((entry) => entry.id === id) ?? null;
  return variable === null ? null : variable.name;
}

interface PropertyRowProps {
  readonly label: string;
  readonly value: string;
  readonly y: number;
  readonly swatch: string | null;
}

function PropertyRow({ label, value, y, swatch }: PropertyRowProps) {
  return (
    <>
      <span
        className="absolute flex items-center text-muted-foreground"
        style={rectStyle({ x: 79.5, y: y - 2.3, w: 7, h: 4.6 })}
      >
        {label}
      </span>
      <span
        className={cn(FIELD, "text-foreground")}
        style={rectStyle({ x: 86.5, y: y - 2.3, w: 7.5, h: 4.6 })}
      >
        {swatch !== null && <Swatch color={swatch} />}
        <span className="truncate">{value}</span>
      </span>
      <span
        className="absolute flex items-center justify-center text-muted-foreground"
        style={centeredAt({ x: 96.5, y }, 2.4, 4)}
      >
        <Hexagon className="size-[1em]" aria-hidden="true" />
      </span>
    </>
  );
}

function VariablePopover({ world }: ClipWorldProps) {
  const options = world.variables.filter((variable) =>
    world.popover === "fillVariables"
      ? variable.kind === "color"
      : variable.kind === "number",
  );
  return (
    <>
      <div
        className={POPOVER}
        style={rectStyle({
          x: 80,
          y: variableOptionPoint(0).y - 3.6,
          w: 18,
          h: options.length * 5.5 + 1.6,
        })}
      />
      {options.map((variable, index) => (
        <span
          key={variable.id}
          className="absolute flex items-center gap-[0.5em] rounded-[0.3em] px-[0.4em] text-foreground"
          style={centeredAt(variableOptionPoint(index), 16, 5)}
        >
          <VariableValue variable={variable} world={world} />
          {variable.name}
        </span>
      ))}
    </>
  );
}

function ExportSection({ world }: ClipWorldProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <>
      <span
        className="absolute flex items-center font-medium text-foreground"
        style={rectStyle({ x: 79.5, y: 34, w: 12, h: 4 })}
      >
        {t("export")}
      </span>
      <span
        className={cn(FIELD, "justify-between text-foreground")}
        style={centeredAt(UI.exportScale, 8, 4.6)}
      >
        {world.exportScale}
        <ChevronDown
          className="size-[1em] text-muted-foreground"
          aria-hidden="true"
        />
      </span>
      <span
        className="absolute flex items-center justify-center rounded-[0.35em] bg-brand font-medium text-on-brand"
        style={centeredAt(UI.exportButton, 7, 4.6)}
      >
        {t("export")}
      </span>
      {world.popover === "scale" && <ScalePopover world={world} />}
    </>
  );
}

function ScalePopover({ world }: ClipWorldProps) {
  return (
    <div
      className={POPOVER}
      style={rectStyle({ x: 80, y: 43.4, w: 8, h: 10.2 })}
    >
      {(["1x", "2x"] as const).map((scale) => (
        <span
          key={scale}
          className={cn(
            "flex flex-1 items-center rounded-[0.3em] px-[0.4em]",
            scale === world.exportScale
              ? "bg-muted text-foreground"
              : "text-muted-foreground",
          )}
        >
          {scale}
        </span>
      ))}
    </div>
  );
}

interface SelectedLayerProps {
  readonly world: EditorWorld;
  readonly selected: ClipLayer;
}

function InspectorHeader({
  selected,
}: {
  readonly selected: ClipLayer | null;
}) {
  const t = useTranslations("docs.clips.stage");

  return (
    <span
      className="absolute flex items-center gap-[0.5em] border-b border-edge px-[0.9em] font-medium text-foreground [&_svg]:size-[1em] [&_svg]:text-muted-foreground"
      style={{
        top: `${STAGE.appBar}%`,
        left: `${STAGE.panelLeft}%`,
        right: 0,
        height: `${STAGE.tabsBottom - STAGE.appBar}%`,
      }}
    >
      {selected === null ? (
        <File aria-hidden="true" />
      ) : (
        iconsWithTools[LAYER_TOOLS[selected.kind]]
      )}
      {selected === null ? t("pageName") : t(`layerNames.${selected.kind}`)}
    </span>
  );
}

function SelectedProperties({ world, selected }: SelectedLayerProps) {
  const t = useTranslations("docs.clips.stage");

  return (
    <>
      <PropertyRow
        label={t("fill")}
        y={UI.fillVariable.y}
        value={variableName(world, selected.fillVar) ?? selected.fill}
        swatch={resolveFill(world, selected)}
      />
      <PropertyRow
        label={t("radius")}
        y={UI.radiusVariable.y}
        value={
          variableName(world, selected.radiusVar) ?? String(selected.radius)
        }
        swatch={null}
      />
      {selected.isAutoLayout && (
        <span
          className="absolute flex items-center gap-[0.4em] rounded-[0.35em] bg-brand/10 px-[0.5em] font-medium text-brand"
          style={rectStyle({ x: 79.5, y: 29, w: 12, h: 4 })}
        >
          {t("autoLayout")}
        </span>
      )}
    </>
  );
}

function Inspector({ world }: ClipWorldProps) {
  const [selectedId] = world.selection;
  const selected =
    world.selection.length === 1 && selectedId !== undefined
      ? findLayer(world, selectedId)
      : null;

  return (
    <>
      <div
        className={cn(PANEL, "right-0 bottom-0 border-l")}
        style={{ top: `${STAGE.appBar}%`, left: `${STAGE.panelLeft}%` }}
      />
      <InspectorHeader selected={selected} />
      {selected !== null && (
        <SelectedProperties world={world} selected={selected} />
      )}
      <ExportSection world={world} />
      {(world.popover === "fillVariables" ||
        world.popover === "radiusVariables") && (
        <VariablePopover world={world} />
      )}
    </>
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

export function ClipEditor({ world }: ClipWorldProps) {
  return (
    <>
      <ClipCanvas world={world} />
      <ClipAppBar world={world} />
      <Toolbar world={world} />
      <Sidebar world={world} />
      <Inspector world={world} />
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
      <ClipToast world={world} />
    </>
  );
}
