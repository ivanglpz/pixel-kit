import { DotGrid } from "@/components/canvas-art/DotGrid";
import {
  MockFillSection,
  MockInspectorHeader,
  MockTypographySection,
} from "@/components/editor-mock/MockInspector";
import {
  MockFontPanel,
  MockIconPanel,
  MockVariablesPanel,
} from "@/components/editor-mock/MockPanels";
import { MockPanel } from "@/components/editor-mock/MockPrimitives";
import { FONT_CATALOG, ICON_CATALOGS } from "@/editor/ui";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Layers, Type } from "lucide-react";
import type { ReactNode } from "react";

export type AuthVariant = "login" | "signup";

interface AuthCanvasHeroProps {
  readonly variant: AuthVariant;
}

const COPY = {
  badge: "Inside the editor",
} as const;

const CAPTIONS = {
  login: {
    title: "Pick up where you left off.",
    body: "Your pages, layers, fonts and variables are right where you left them.",
  },
  signup: {
    title: "Everything you need to design.",
    body: `${FONT_CATALOG.length} fonts, ${ICON_CATALOGS.length} icon and logo sets, variables with modes, and an MCP server for your AI.`,
  },
} as const satisfies Record<AuthVariant, { title: string; body: string }>;

const LOGIN_FONTS = [
  "Plus Jakarta Sans",
  "Playfair Display",
  "DM Serif Display",
  "Caveat",
  "Space Mono",
  "Pixelify Sans",
] as const;

const VARIABLE_MODES = ["Light", "Dark"] as const;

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
  return (
    <>
      <MockInspectorHeader name="Headline" icon={<Type />} />
      <MockTypographySection
        family="Playfair Display"
        weight="Regular"
        size="40"
      />
      <MockFillSection hex="#1C1917" variable="text/strong" />
    </>
  );
}

function SignupIcons() {
  return <MockIconPanel catalogName="Lucide" />;
}

function SignupVariables() {
  return <MockVariablesPanel modes={VARIABLE_MODES} activeMode="Light" />;
}

const PANELS = {
  login: [
    { id: "fonts", Panel: LoginFonts },
    { id: "inspector", Panel: LoginInspector },
  ],
  signup: [
    { id: "icons", Panel: SignupIcons },
    { id: "variables", Panel: SignupVariables },
  ],
} as const satisfies Record<
  AuthVariant,
  readonly { readonly id: string; readonly Panel: () => ReactNode }[]
>;

export function AuthCanvasHero({ variant }: AuthCanvasHeroProps) {
  const caption = CAPTIONS[variant];
  const panels = PANELS[variant];
  const [{ Panel: MobilePanel }] = panels;

  return (
    <div
      aria-hidden="true"
      className="relative h-36 shrink-0 overflow-hidden rounded-b-2xl border-b border-border bg-muted/40 select-none lg:m-3 lg:h-auto lg:rounded-xl lg:border"
    >
      <DotGrid />
      <div className="absolute -top-1/4 -right-1/4 size-3/4 rounded-full bg-brand-soft blur-3xl" />
      <MockPanel className="absolute top-4 left-1/2 w-64 -translate-x-1/2 lg:hidden">
        <MobilePanel />
      </MockPanel>
      <div className="absolute inset-0 max-lg:hidden">
        {panels.map(({ id, Panel }, index) => (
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
      <div className="absolute bottom-6 left-6 max-w-md rounded-xl border border-border bg-background/80 px-5 py-4 backdrop-blur-md max-lg:hidden">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
          <Layers className="size-3.5" />
          {COPY.badge}
        </span>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {caption.title}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{caption.body}</p>
      </div>
    </div>
  );
}
