import { cn } from "@/lib/utils";
import {
  FONT_CATALOG,
  FONT_CATEGORIES,
  ICON_CATALOGS,
  type FontCatalogEntry,
} from "@/editor/ui";
import {
  Bell,
  Camera,
  Check,
  Coffee,
  Heart,
  Leaf,
  MapPin,
  Moon,
  Music,
  Search,
  ShoppingBag,
  Star,
  Sun,
  User,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  MockChips,
  MockSectionHeader,
  MockSegmented,
  MockTabs,
} from "./MockPrimitives";
import { useCatalogFontStyle } from "@/features/marketing/hooks/useCatalogFontStyle";

interface MockFontPanelProps {
  readonly families: readonly string[];
  readonly selectedFamily: string;
}

interface MockFontRowProps {
  readonly entry: FontCatalogEntry;
  readonly selected: boolean;
}

interface MockBrowserHeaderProps {
  readonly title: string;
  readonly placeholder: string;
}

interface MockIconPanelProps {
  readonly catalogName: string;
}

interface MockVariablesPanelProps {
  readonly activeMode: MockMode;
}

interface MockVariableGroupProps {
  readonly title: string;
  readonly variables: readonly MockVariable[];
}

interface MockVariable {
  readonly name: string;
  readonly value: string;
  readonly swatch: string | null;
  readonly glyph: string;
}

const SIDEBAR_TABS = ["layers", "assets", "variables"] as const;

const MOCK_MODES = ["light", "dark"] as const;

export type MockMode = (typeof MOCK_MODES)[number];

const ICON_SET_NAMES = ICON_CATALOGS.filter(
  (catalog) => catalog.group === "icons",
).map((catalog) => catalog.name);

const ICON_GRID: readonly {
  readonly name: string;
  readonly Icon: LucideIcon;
}[] = [
  { name: "coffee", Icon: Coffee },
  { name: "heart", Icon: Heart },
  { name: "star", Icon: Star },
  { name: "sun", Icon: Sun },
  { name: "moon", Icon: Moon },
  { name: "camera", Icon: Camera },
  { name: "music", Icon: Music },
  { name: "map-pin", Icon: MapPin },
  { name: "bell", Icon: Bell },
  { name: "user", Icon: User },
  { name: "shopping-bag", Icon: ShoppingBag },
  { name: "leaf", Icon: Leaf },
  { name: "zap", Icon: Zap },
  { name: "search", Icon: Search },
  { name: "check", Icon: Check },
];

const SELECTED_ICON = "coffee";

const COLOR_VARIABLES: readonly MockVariable[] = [
  { name: "brand/primary", value: "6D5DFC", swatch: "#6D5DFC", glyph: "" },
  { name: "brand/accent", value: "F97362", swatch: "#F97362", glyph: "" },
  { name: "surface/base", value: "FFFDF8", swatch: "#FFFDF8", glyph: "" },
  { name: "text/strong", value: "1C1917", swatch: "#1C1917", glyph: "" },
];

const NUMBER_VARIABLES: readonly MockVariable[] = [
  { name: "radius/md", value: "12", swatch: null, glyph: "#" },
  { name: "spacing/lg", value: "24", swatch: null, glyph: "#" },
];

const TEXT_STYLE_VARIABLES: readonly MockVariable[] = [
  {
    name: "heading/xl",
    value: "Playfair Display · 40",
    swatch: null,
    glyph: "Aa",
  },
  { name: "body/md", value: "DM Sans · 16", swatch: null, glyph: "Aa" },
];

function pickFonts(families: readonly string[]): readonly FontCatalogEntry[] {
  return families.flatMap((family) =>
    FONT_CATALOG.filter((entry: FontCatalogEntry) => entry.family === family),
  );
}

function MockBrowserHeader({ title, placeholder }: MockBrowserHeaderProps) {
  return (
    <>
      <span className="flex h-8 items-center justify-between">
        <span className="text-sm font-semibold">{title}</span>
        <X className="size-3.5 text-subtle" />
      </span>
      <span className="flex h-8 items-center gap-2 rounded-md bg-field px-2.5 text-sm text-faint">
        <Search className="size-3.5 shrink-0" />
        <span className="truncate">{placeholder}</span>
      </span>
    </>
  );
}

function MockFontRow({ entry, selected }: MockFontRowProps) {
  const t = useTranslations("editorMock");
  const font = useCatalogFontStyle(entry.family, 0.875);

  return (
    <li
      className={cn(
        "flex h-8 items-center gap-2 rounded-md px-1.5",
        selected && "bg-selected",
      )}
    >
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm leading-tight",
          font.ready ? "text-text" : "text-subtle",
        )}
        style={font.style}
      >
        {entry.family}
      </span>
      {selected ? (
        <Check className="size-3.5 shrink-0 text-brand" />
      ) : (
        <span className="shrink-0 text-2xs text-faint">
          {t("weights", { count: entry.weights.length })}
        </span>
      )}
    </li>
  );
}

export function MockFontPanel({
  families,
  selectedFamily,
}: MockFontPanelProps) {
  const t = useTranslations("editorMock");
  const tFonts = useTranslations("editor.fonts");

  const entries = pickFonts(families);
  const allCategories = t("allCategories");

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2 p-3 pb-2">
        <MockBrowserHeader title={t("fonts")} placeholder={t("searchFonts")} />
        <MockChips
          options={[
            allCategories,
            ...FONT_CATEGORIES.map((category) =>
              tFonts(`categories.${category}`),
            ),
          ]}
          active={allCategories}
        />
      </div>
      <ul className="flex flex-col gap-px px-1.5 pb-1.5">
        {entries.map((entry) => (
          <MockFontRow
            key={entry.id}
            entry={entry}
            selected={entry.family === selectedFamily}
          />
        ))}
      </ul>
      <span className="flex h-8 items-center border-t border-edge px-3 text-2xs text-faint tabular-nums">
        {t("fontCount", { count: FONT_CATALOG.length })}
      </span>
    </div>
  );
}

export function MockIconPanel({ catalogName }: MockIconPanelProps) {
  const t = useTranslations("editorMock");

  return (
    <div className="flex flex-col gap-2 p-3">
      <MockBrowserHeader
        title={t("iconsAndLogos")}
        placeholder={t("searchIcons")}
      />
      <MockSegmented options={[t("icons"), t("logos")]} active={t("icons")} />
      <MockChips
        options={[t("allCategories"), ...ICON_SET_NAMES]}
        active={catalogName}
      />
      <div className="grid grid-cols-5 gap-1 pt-1">
        {ICON_GRID.map(({ name, Icon }) => (
          <span
            key={name}
            className={cn(
              "flex aspect-square items-center justify-center rounded-md bg-field text-text",
              name === SELECTED_ICON && "bg-brand-soft text-brand",
            )}
          >
            <Icon className="size-4" />
          </span>
        ))}
      </div>
    </div>
  );
}

function MockVariableGroup({ title, variables }: MockVariableGroupProps) {
  return (
    <>
      <MockSectionHeader title={title} />
      <ul className="flex flex-col gap-px px-2">
        {variables.map((variable) => (
          <li
            key={variable.name}
            className="flex h-7 items-center gap-2 rounded-md px-1.5 text-xs"
          >
            <span
              className="flex size-4 shrink-0 items-center justify-center rounded-sm border border-edge bg-field text-2xs text-subtle"
              style={
                variable.swatch === null
                  ? undefined
                  : { backgroundColor: variable.swatch }
              }
            >
              {variable.glyph}
            </span>
            <span className="min-w-0 flex-1 truncate">{variable.name}</span>
            <span className="truncate text-2xs text-faint tabular-nums">
              {variable.value}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function MockVariablesPanel({ activeMode }: MockVariablesPanelProps) {
  const t = useTranslations("editorMock");

  return (
    <div className="flex flex-col pb-2">
      <MockTabs
        tabs={SIDEBAR_TABS.map((tab) => t(`tabs.${tab}`))}
        active={t("tabs.variables")}
      />
      <div className="flex h-11 items-center gap-2 border-b border-edge px-3">
        <span className="shrink-0 text-2xs text-subtle">{t("mode")}</span>
        <MockSegmented
          options={MOCK_MODES.map((mode) => t(`modes.${mode}`))}
          active={t(`modes.${activeMode}`)}
          className="flex-1"
        />
      </div>
      <MockVariableGroup title={t("colors")} variables={COLOR_VARIABLES} />
      <MockVariableGroup title={t("numbers")} variables={NUMBER_VARIABLES} />
      <MockVariableGroup
        title={t("textStyles")}
        variables={TEXT_STYLE_VARIABLES}
      />
    </div>
  );
}
