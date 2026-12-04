import {
  at,
  HeroButton,
  HeroHeadline,
  HeroIntro,
  Selectable,
  type HeroScreenProps,
} from "@/features/marketing/components/home/HeroLayers";
import { tint } from "@/features/marketing/utils/hero-color";
import type { HeroTheme } from "@/features/marketing/utils/hero-script";
import {
  Activity,
  BatteryFull,
  Bell,
  CalendarDays,
  ChartColumn,
  House,
  User,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

interface ThemedProps {
  readonly theme: HeroTheme;
}

interface RingProps extends ThemedProps {
  readonly radius: number;
  readonly percent: number;
  readonly isPrimary: boolean;
}

interface TabItem {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly isActive: boolean;
}

const RING_CENTER = 50;

const OUTER_RADIUS = 42;

const INNER_RADIUS = 27;

const OUTER_PERCENT = 72;

const INNER_PERCENT = 48;

const WEEK_HEIGHTS = [14, 22, 18, 30, 26, 34, 10] as const;

const TODAY_INDEX = 4;

const TABS: readonly TabItem[] = [
  { id: "home", icon: House, isActive: true },
  { id: "stats", icon: ChartColumn, isActive: false },
  { id: "plans", icon: CalendarDays, isActive: false },
  { id: "profile", icon: User, isActive: false },
];

function circumference(radius: number): number {
  return 2 * Math.PI * radius;
}

function arcDash(radius: number, percent: number): string {
  return `${(percent / 100) * circumference(radius)} ${circumference(radius)}`;
}

function Glow({ theme }: ThemedProps) {
  return (
    <>
      <span
        className="absolute rounded-full"
        style={{
          ...at(150, -70),
          width: 200,
          height: 200,
          backgroundColor: tint(theme.accent, 45),
        }}
      />
      <span
        className="absolute rounded-full"
        style={{
          ...at(-80, 360),
          width: 200,
          height: 200,
          backgroundColor: tint(theme.primary, 18),
        }}
      />
    </>
  );
}

function StatusBar({ theme }: ThemedProps) {
  return (
    <>
      <span
        className="absolute top-3.5 left-7 text-xs font-semibold"
        style={{ color: theme.text }}
      >
        9:41
      </span>
      <span className="absolute top-2.5 left-1/2 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-black" />
      <span
        className="absolute top-3.5 right-6 flex items-center gap-1"
        style={{ color: theme.text }}
      >
        <Wifi className="size-3.5" />
        <BatteryFull className="size-4" />
      </span>
    </>
  );
}

function Header({ design }: Pick<HeroScreenProps, "design">) {
  const t = useTranslations("landing.mock.designs.mobile");
  const { theme } = design;

  return (
    <div
      className="absolute flex items-center justify-between"
      style={{ ...at(24, 50), width: 252 }}
    >
      <span className="flex items-center gap-2">
        <span
          className="flex size-7 items-center justify-center rounded-lg"
          style={{
            backgroundColor: tint(theme.primary, 16),
            color: theme.primary,
          }}
        >
          <Activity className="size-4" />
        </span>
        <span className="text-sm font-semibold" style={{ color: theme.text }}>
          {t("brand")}
        </span>
      </span>
      <span
        className="relative flex size-8 items-center justify-center rounded-full"
        style={{ backgroundColor: tint(theme.text, 8), color: theme.text }}
      >
        <Bell className="size-4" />
        <span
          className="absolute top-1.5 right-2 size-1.5 rounded-full"
          style={{ backgroundColor: theme.primary }}
        />
      </span>
    </div>
  );
}

function Ring({ theme, radius, percent, isPrimary }: RingProps) {
  return (
    <>
      <circle
        cx={RING_CENTER}
        cy={RING_CENTER}
        r={radius}
        fill="none"
        strokeWidth="9"
        stroke={theme.accent}
        strokeOpacity="0.28"
      />
      <circle
        cx={RING_CENTER}
        cy={RING_CENTER}
        r={radius}
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        stroke={isPrimary ? theme.primary : theme.accent}
        strokeDasharray={arcDash(radius, percent)}
      />
    </>
  );
}

function Rings({ theme }: ThemedProps) {
  return (
    <span className="relative flex size-[104px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <Ring
          theme={theme}
          radius={OUTER_RADIUS}
          percent={OUTER_PERCENT}
          isPrimary
        />
        <Ring
          theme={theme}
          radius={INNER_RADIUS}
          percent={INNER_PERCENT}
          isPrimary={false}
        />
      </svg>
      <span
        className="absolute text-base font-semibold tabular-nums"
        style={{ color: theme.text }}
      >
        {OUTER_PERCENT}%
      </span>
    </span>
  );
}

function ProgressCard({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.mobile.details");

  return (
    <div
      className="relative flex size-full items-center gap-4 overflow-hidden rounded-3xl px-4"
      style={{
        backgroundColor: tint(theme.text, 7),
        border: `1px solid ${tint(theme.text, 10)}`,
      }}
    >
      <span
        className="absolute -top-10 -left-10 size-32 rounded-full"
        style={{ backgroundColor: tint(theme.primary, 22) }}
      />
      <Rings theme={theme} />
      <span className="relative flex flex-col items-start gap-1">
        <span className="text-xs" style={{ color: theme.muted }}>
          {t("goal")}
        </span>
        <span
          className="text-base font-semibold whitespace-nowrap"
          style={{ color: theme.text }}
        >
          {t("steps")}
        </span>
        <span
          className="rounded-full px-2 py-0.5 text-2xs font-medium whitespace-nowrap"
          style={{
            backgroundColor: tint(theme.primary, 16),
            color: theme.primary,
          }}
        >
          {t("trend")}
        </span>
      </span>
    </div>
  );
}

function WeekStrip({ theme }: ThemedProps) {
  const t = useTranslations("landing.mock.designs.mobile.details");
  const days = t("days").split(" ");

  return (
    <div
      className="flex h-16 items-end justify-between rounded-2xl px-4 pb-2"
      style={{ backgroundColor: tint(theme.text, 6) }}
    >
      {WEEK_HEIGHTS.map((height, index) => (
        <span
          key={`${days[index]}-${height}`}
          className="flex flex-col items-center gap-1"
        >
          <span
            className="w-3.5 rounded-full"
            style={{
              height,
              backgroundColor:
                index === TODAY_INDEX ? theme.primary : tint(theme.accent, 55),
            }}
          />
          <span
            className="text-2xs"
            style={{
              color: index === TODAY_INDEX ? theme.text : theme.muted,
            }}
          >
            {days[index]}
          </span>
        </span>
      ))}
    </div>
  );
}

function TabBar({ theme }: ThemedProps) {
  return (
    <>
      <div
        className="absolute flex h-12 items-center justify-around rounded-3xl"
        style={{
          ...at(24, 530),
          width: 252,
          backgroundColor: tint(theme.text, 8),
          border: `1px solid ${tint(theme.text, 10)}`,
        }}
      >
        {TABS.map(({ id, icon: Icon, isActive }) => (
          <span
            key={id}
            className="flex size-9 items-center justify-center rounded-full"
            style={{
              backgroundColor: isActive ? theme.primary : "transparent",
              color: isActive ? theme.surface : theme.muted,
            }}
          >
            <Icon className="size-[18px]" />
          </span>
        ))}
      </div>
      <span
        className="absolute bottom-1.5 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full"
        style={{ backgroundColor: tint(theme.text, 45) }}
      />
    </>
  );
}

export function HeroMobileScreen({ design, beat, animated }: HeroScreenProps) {
  const t = useTranslations("landing.mock.designs.mobile.details");
  const { theme } = design;
  const common = { design, beat, animated } as const;

  return (
    <>
      <Glow theme={theme} />
      <StatusBar theme={theme} />
      <Header design={design} />
      <span
        className="absolute text-xs"
        style={{ ...at(24, 84), color: theme.muted }}
      >
        {t("greeting")}
      </span>
      <div
        className="absolute flex flex-col"
        style={{ ...at(24, 100), width: 252 }}
      >
        <HeroHeadline {...common} />
        <HeroIntro {...common} className="mt-2" />
        <HeroButton {...common} className="mt-3.5" />
        <Selectable layer="cover" {...common} className="mt-3.5">
          <ProgressCard theme={theme} />
        </Selectable>
        <div className="mt-3">
          <WeekStrip theme={theme} />
        </div>
      </div>
      <TabBar theme={theme} />
    </>
  );
}
