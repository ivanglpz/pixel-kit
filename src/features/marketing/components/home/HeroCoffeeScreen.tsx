import { HeroCoffeeCup } from "@/features/marketing/components/home/HeroCoffeeCup";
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
import { Coffee, ShoppingBag, Star } from "lucide-react";
import { useTranslations } from "next-intl";

interface ThemedProps {
  readonly theme: HeroTheme;
}

const AVATAR_OFFSETS = [0, 14, 28] as const;

function Backdrop({ theme }: ThemedProps) {
  return (
    <>
      <span
        className="absolute rounded-full"
        style={{
          ...at(-96, 236),
          width: 280,
          height: 280,
          backgroundColor: tint(theme.accent, 26),
        }}
      />
      <span
        className="absolute rounded-full border"
        style={{
          ...at(318, 44),
          width: 232,
          height: 232,
          borderColor: tint(theme.text, 14),
        }}
      />
    </>
  );
}

function NavBrand({ design }: Pick<HeroScreenProps, "design">) {
  const t = useTranslations("landing.mock.designs.coffee");
  const fontStyle = useCatalogFontStyle(design.theme.font, 1);
  const { theme } = design;

  return (
    <span className="flex items-center gap-2">
      <span
        className="flex size-7 items-center justify-center rounded-full"
        style={{ backgroundColor: theme.primary, color: theme.surface }}
      >
        <Coffee className="size-4" />
      </span>
      <span
        className="text-lg"
        style={{ color: theme.text, fontFamily: fontStyle.style.fontFamily }}
      >
        {t("brand")}
      </span>
    </span>
  );
}

function NavLinks({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.coffee.details");
  const links = [t("navOne"), t("navTwo"), t("navThree")];

  return (
    <span className="ml-auto flex items-center gap-5 text-xs font-medium">
      {links.map((link, index) => (
        <span
          key={link}
          style={{ color: index === 0 ? theme.text : theme.muted }}
        >
          {link}
        </span>
      ))}
    </span>
  );
}

function Nav({ design }: Pick<HeroScreenProps, "design">) {
  const t = useTranslations("landing.mock.designs.coffee.details");
  const { theme } = design;

  return (
    <div
      className="absolute inset-x-0 top-0 flex h-16 items-center gap-5 px-10"
      style={{ borderBottom: `1px solid ${tint(theme.text, 10)}` }}
    >
      <NavBrand design={design} />
      <NavLinks theme={theme} />
      <span
        className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
        style={{ backgroundColor: theme.text, color: theme.surface }}
      >
        <ShoppingBag className="size-3.5" />
        {t("cart")}
      </span>
    </div>
  );
}

function Badge({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.coffee.details");

  return (
    <span
      className="flex h-[26px] w-fit items-center gap-1.5 rounded-full px-3 text-xs font-medium"
      style={{
        backgroundColor: tint(theme.primary, 12),
        color: theme.primary,
      }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: theme.primary }}
      />
      {t("badge")}
    </span>
  );
}

function Price({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.coffee.details");

  return (
    <span className="flex flex-col">
      <span
        className="text-base leading-tight font-semibold"
        style={{ color: theme.text }}
      >
        {t("price")}
      </span>
      <span className="text-xs" style={{ color: theme.muted }}>
        {t("priceNote")}
      </span>
    </span>
  );
}

function Avatars({ theme }: ThemedProps) {
  const colors = [theme.primary, theme.accent, theme.text] as const;

  return (
    <span className="relative h-[22px] w-[50px]">
      {AVATAR_OFFSETS.map((offset, index) => (
        <span
          key={offset}
          className="absolute top-0 size-[22px] rounded-full border-2"
          style={{
            left: offset,
            backgroundColor: colors[index],
            borderColor: theme.surface,
          }}
        />
      ))}
    </span>
  );
}

function RatingCard({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.coffee.details");

  return (
    <span
      className="absolute z-10 flex items-center gap-3 rounded-2xl py-2.5 pr-4 pl-3 shadow-lg"
      style={{
        ...at(298, 282),
        backgroundColor: theme.surface,
        border: `1px solid ${tint(theme.text, 8)}`,
      }}
    >
      <Avatars theme={theme} />
      <span className="flex flex-col">
        <span
          className="flex items-center gap-1 text-sm leading-tight font-semibold"
          style={{ color: theme.text }}
        >
          <Star
            className="size-3.5"
            style={{ color: theme.accent, fill: theme.accent }}
          />
          {t("rating")}
        </span>
        <span className="text-2xs" style={{ color: theme.muted }}>
          {t("reviews")}
        </span>
      </span>
    </span>
  );
}

function Seal({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.coffee.details");

  return (
    <span
      className="absolute z-10 flex size-[62px] -rotate-12 items-center justify-center rounded-full p-2 text-center text-2xs leading-tight font-semibold shadow-md"
      style={{
        ...at(486, 58),
        backgroundColor: theme.text,
        color: theme.surface,
      }}
    >
      {t("seal")}
    </span>
  );
}

export function HeroCoffeeScreen({ design, beat, animated }: HeroScreenProps) {
  const { theme } = design;
  const common = { design, beat, animated } as const;

  return (
    <>
      <Backdrop theme={theme} />
      <Nav design={design} />
      <div
        className="absolute flex flex-col items-start"
        style={{ ...at(40, 96), width: 296 }}
      >
        <Badge theme={theme} />
        <HeroHeadline {...common} className="mt-3.5" />
        <HeroIntro {...common} className="mt-3" />
        <div className="mt-5 flex items-center gap-4">
          <HeroButton {...common} />
          <Price theme={theme} />
        </div>
      </div>
      <Selectable
        layer="cover"
        {...common}
        className="absolute"
        style={at(344, 76)}
      >
        <div
          className="size-full overflow-hidden shadow-xl"
          style={{
            backgroundColor: theme.accent,
            borderRadius: "88px 88px 18px 18px",
          }}
        >
          <HeroCoffeeCup theme={theme} />
        </div>
      </Selectable>
      <RatingCard theme={theme} />
      <Seal theme={theme} />
    </>
  );
}
