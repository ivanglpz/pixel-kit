import { DotGrid } from "@/features/marketing/components/canvas-art/DotGrid";
import {
  MockFillSection,
  MockInspectorHeader,
  MockTypographySection,
} from "@/features/marketing/components/editor-mock/MockInspector";
import { MockFontPanel } from "@/features/marketing/components/editor-mock/MockPanels";
import { MockPanel } from "@/features/marketing/components/editor-mock/MockPrimitives";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Layers, Type } from "lucide-react";
import { useTranslations } from "next-intl";

const LOGIN_FONTS = [
  "Plus Jakarta Sans",
  "Playfair Display",
  "DM Serif Display",
  "Caveat",
  "Space Mono",
  "Pixelify Sans",
] as const;

const CARD_POSITIONS = [
  "top-[7%] left-[7%] w-[44%] -rotate-2",
  "top-[14%] right-[7%] w-[44%] rotate-2",
] as const;

function LoginFonts() {
  return (
    <MockFontPanel families={LOGIN_FONTS} selectedFamily="Playfair Display" />
  );
}

function LoginInspector() {
  const t = useTranslations("editorMock");

  return (
    <>
      <MockInspectorHeader name={t("layerNames.headline")} icon={<Type />} />
      <MockTypographySection
        family="Playfair Display"
        weight={t("weightRegular")}
        size="40"
      />
      <MockFillSection hex="#1C1917" variable="text/strong" />
    </>
  );
}

const PANELS = [
  { id: "fonts", Panel: LoginFonts },
  { id: "inspector", Panel: LoginInspector },
] as const;

function DesktopPanels() {
  return (
    <div className="absolute inset-0 max-lg:hidden">
      {PANELS.map(({ id, Panel }, index) => (
        <motion.div
          key={id}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 + index * 0.12 }}
          className={cn(
            "absolute max-w-72 motion-reduce:rotate-0",
            CARD_POSITIONS[index],
          )}
        >
          <MockPanel>
            <Panel />
          </MockPanel>
        </motion.div>
      ))}
    </div>
  );
}

function HeroCaption() {
  const t = useTranslations("auth.hero");

  return (
    <div className="absolute bottom-6 left-6 max-w-md rounded-xl border border-border bg-background/80 px-5 py-4 backdrop-blur-md max-lg:hidden">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
        <Layers className="size-3.5" />
        {t("badge")}
      </span>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
        {t("login.title")}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{t("login.body")}</p>
    </div>
  );
}

export function AuthCanvasHero() {
  const [{ Panel: MobilePanel }] = PANELS;

  return (
    <div
      aria-hidden="true"
      className="relative h-36 shrink-0 overflow-hidden rounded-b-2xl border-b border-border bg-muted/40 select-none lg:m-3 lg:h-auto lg:rounded-xl lg:border"
    >
      <DotGrid />
      <MockPanel className="absolute top-4 left-1/2 w-64 -translate-x-1/2 lg:hidden">
        <MobilePanel />
      </MockPanel>
      <DesktopPanels />
      <HeroCaption />
    </div>
  );
}
