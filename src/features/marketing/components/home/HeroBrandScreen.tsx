import {
  at,
  HeroButton,
  HeroHeadline,
  HeroIntro,
  Selectable,
  type HeroScreenProps,
} from "@/features/marketing/components/home/HeroLayers";
import { useCatalogFontStyle } from "@/features/marketing/hooks/useCatalogFontStyle";
import { tint } from "@/features/marketing/utils/hero-color";
import type { HeroTheme } from "@/features/marketing/utils/hero-script";
import { useTranslations } from "next-intl";

interface ThemedProps {
  readonly theme: HeroTheme;
}

interface LogoMarkProps {
  readonly first: string;
  readonly second: string;
  readonly size: number;
}

interface TileProps extends ThemedProps {
  readonly isDark: boolean;
}

const FORMATS = ["PNG", "SVG", "PDF"] as const;

const BODY_FONT = "Inter";

function LogoMark({ first, second, size }: LogoMarkProps) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size}>
      <circle cx="15" cy="20" r="12" fill={first} />
      <circle cx="25" cy="20" r="12" fill={second} fillOpacity="0.88" />
    </svg>
  );
}

function Sparkle({ theme }: ThemedProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="absolute"
      style={{ ...at(264, 84), width: 30, height: 30 }}
    >
      <path
        d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z"
        fill={theme.accent}
      />
    </svg>
  );
}

function Backdrop({ theme }: ThemedProps) {
  return (
    <>
      <span
        className="absolute rounded-full"
        style={{
          ...at(440, -110),
          width: 320,
          height: 320,
          backgroundColor: tint(theme.accent, 22),
        }}
      />
      <span
        className="absolute rounded-full"
        style={{
          ...at(-70, 280),
          width: 190,
          height: 190,
          backgroundColor: tint(theme.primary, 10),
        }}
      />
    </>
  );
}

function Header({ design }: Pick<HeroScreenProps, "design">) {
  const t = useTranslations("landing.mock.designs.brand");
  const fontStyle = useCatalogFontStyle(design.theme.font, 1);
  const { theme } = design;

  return (
    <div
      className="absolute flex items-center justify-between"
      style={{ ...at(32, 22), width: 536 }}
    >
      <span className="flex items-center gap-2">
        <LogoMark first={theme.primary} second={theme.accent} size={30} />
        <span
          className="text-xl"
          style={{ color: theme.text, fontFamily: fontStyle.style.fontFamily }}
        >
          {t("brand")}
        </span>
      </span>
      <span
        className="rounded-full px-2.5 py-1 text-2xs font-medium"
        style={{
          color: theme.muted,
          border: `1px solid ${tint(theme.text, 16)}`,
        }}
      >
        {t("details.version")}
      </span>
    </div>
  );
}

function Formats({ theme }: ThemedProps) {
  return (
    <span className="flex items-center gap-1.5">
      {FORMATS.map((format) => (
        <span
          key={format}
          className="rounded-md px-2 py-1 text-2xs font-semibold"
          style={{
            color: theme.muted,
            backgroundColor: tint(theme.text, 7),
          }}
        >
          {format}
        </span>
      ))}
    </span>
  );
}

function TypeNames({ design }: Pick<HeroScreenProps, "design">) {
  const display = useCatalogFontStyle(design.theme.font, 1);

  return (
    <span
      className="text-sm"
      style={{
        color: design.theme.text,
        fontFamily: display.style.fontFamily,
      }}
    >
      {design.theme.font}
    </span>
  );
}

function Specimen({ design }: Pick<HeroScreenProps, "design">) {
  const t = useTranslations("landing.mock.designs.brand.details");
  const display = useCatalogFontStyle(design.theme.font, 1);
  const body = useCatalogFontStyle(BODY_FONT, 1);
  const { theme } = design;

  return (
    <div
      className="absolute flex items-center gap-4 pt-3.5"
      style={{
        ...at(32, 296),
        width: 290,
        borderTop: `1px solid ${tint(theme.text, 14)}`,
      }}
    >
      <span
        className="text-5xl leading-none"
        style={{ color: theme.primary, fontFamily: display.style.fontFamily }}
      >
        Aa
      </span>
      <span className="flex flex-col gap-0.5">
        <span
          className="text-2xs font-semibold tracking-wider uppercase"
          style={{ color: theme.muted }}
        >
          {t("typeface")}
        </span>
        <TypeNames design={design} />
        <span
          className="text-xs"
          style={{ color: theme.muted, fontFamily: body.style.fontFamily }}
        >
          + {BODY_FONT}
        </span>
      </span>
    </div>
  );
}

function Palette({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.brand.details");
  const chips = [
    { color: theme.accent, border: "transparent" },
    { color: theme.text, border: "transparent" },
    { color: theme.muted, border: "transparent" },
    { color: theme.surface, border: tint(theme.text, 16) },
  ] as const;

  return (
    <div className="flex size-full flex-col gap-1.5">
      <span
        className="relative flex h-24 flex-col justify-end overflow-hidden rounded-2xl p-3.5"
        style={{ backgroundColor: theme.primary, color: theme.surface }}
      >
        <span
          className="absolute -top-8 -right-8 size-28 rounded-full border-[14px]"
          style={{ borderColor: tint(theme.surface, 16) }}
        />
        <span className="text-2xs font-medium tracking-wider uppercase opacity-80">
          {t("primary")}
        </span>
        <span className="font-mono text-base font-semibold">
          {theme.primary}
        </span>
      </span>
      <span className="flex flex-1 gap-1.5">
        {chips.map((chip) => (
          <span
            key={chip.color}
            className="flex-1 rounded-xl"
            style={{
              backgroundColor: chip.color,
              border: `1px solid ${chip.border}`,
            }}
          />
        ))}
      </span>
    </div>
  );
}

function LogoTile({ theme, isDark }: TileProps) {
  const t = useTranslations("landing.mock.designs.brand.details");

  return (
    <span
      className="relative flex h-[86px] w-[102px] items-center justify-center rounded-2xl shadow-sm"
      style={{
        backgroundColor: isDark ? theme.primary : "#FFFFFF",
        border: `1px solid ${tint(theme.text, isDark ? 0 : 10)}`,
      }}
    >
      <LogoMark
        first={isDark ? theme.surface : theme.primary}
        second={theme.accent}
        size={38}
      />
      <span
        className="absolute bottom-1.5 left-2.5 text-2xs"
        style={{ color: isDark ? tint(theme.surface, 80) : theme.muted }}
      >
        {isDark ? t("dark") : t("light")}
      </span>
    </span>
  );
}

export function HeroBrandScreen({ design, beat, animated }: HeroScreenProps) {
  const { theme } = design;
  const common = { design, beat, animated } as const;

  return (
    <>
      <Backdrop theme={theme} />
      <Header design={design} />
      <Sparkle theme={theme} />
      <div
        className="absolute flex flex-col items-start"
        style={{ ...at(32, 80), width: 290 }}
      >
        <HeroHeadline {...common} />
        <HeroIntro {...common} className="mt-3.5" />
        <div className="mt-[18px] flex items-center gap-3">
          <HeroButton {...common} />
          <Formats theme={theme} />
        </div>
      </div>
      <Specimen design={design} />
      <Selectable
        layer="cover"
        {...common}
        className="absolute"
        style={at(356, 80)}
      >
        <Palette theme={theme} />
      </Selectable>
      <div
        className="absolute flex gap-2"
        style={{ ...at(356, 262), width: 212 }}
      >
        <LogoTile theme={theme} isDark={false} />
        <LogoTile theme={theme} isDark />
      </div>
    </>
  );
}
