import type { HeroTheme } from "@/features/marketing/utils/hero-script";

interface ThemedProps {
  readonly theme: HeroTheme;
}

const BEANS = [
  { x: 26, y: 244, angle: -28 },
  { x: 150, y: 240, angle: 32 },
  { x: 124, y: 262, angle: -12 },
  { x: 54, y: 262, angle: 18 },
] as const;

const STEAM = [
  "M70 120 C60 106 80 100 70 84",
  "M88 124 C78 108 98 100 88 80",
  "M106 120 C96 106 116 100 106 86",
] as const;

const SPARKLES = [
  { x: 30, y: 58 },
  { x: 148, y: 46 },
  { x: 140, y: 92 },
] as const;

function Scene({ theme }: ThemedProps) {
  return (
    <>
      <circle cx="88" cy="132" r="64" fill={theme.surface} fillOpacity="0.45" />
      <circle cx="88" cy="132" r="42" fill={theme.surface} fillOpacity="0.5" />
      {SPARKLES.map((spark) => (
        <circle
          key={spark.x}
          cx={spark.x}
          cy={spark.y}
          r="2.5"
          fill={theme.surface}
        />
      ))}
      <rect x="0" y="196" width="176" height="80" fill={theme.primary} />
    </>
  );
}

function Beans({ theme }: ThemedProps) {
  return (
    <>
      {BEANS.map((bean) => (
        <g
          key={bean.x}
          transform={`translate(${bean.x} ${bean.y}) rotate(${bean.angle})`}
        >
          <ellipse rx="8" ry="5" fill={theme.text} />
          <path
            d="M-6 0 Q0 -2.5 6 0"
            fill="none"
            stroke={theme.accent}
            strokeWidth="1"
          />
        </g>
      ))}
    </>
  );
}

function Saucer({ theme }: ThemedProps) {
  return (
    <>
      <ellipse
        cx="88"
        cy="222"
        rx="72"
        ry="8"
        fill={theme.text}
        fillOpacity="0.22"
      />
      <ellipse cx="88" cy="210" rx="68" ry="10" fill={theme.surface} />
      <ellipse
        cx="88"
        cy="208"
        rx="52"
        ry="6"
        fill={theme.text}
        fillOpacity="0.12"
      />
    </>
  );
}

function Mug({ theme }: ThemedProps) {
  return (
    <>
      <path
        d="M132 158 C162 154 162 192 126 190"
        fill="none"
        stroke={theme.surface}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M44 146 H132 V166 C132 192 114 208 88 208 C62 208 44 192 44 166 Z"
        fill={theme.surface}
      />
      <path
        d="M44.5 170 H131.5"
        stroke={theme.primary}
        strokeWidth="6"
        fill="none"
      />
      <ellipse
        cx="88"
        cy="146"
        rx="44"
        ry="9"
        fill={theme.text}
        stroke={theme.surface}
        strokeWidth="3"
      />
      <ellipse
        cx="78"
        cy="145"
        rx="18"
        ry="3"
        fill={theme.accent}
        fillOpacity="0.5"
      />
    </>
  );
}

function Steam({ theme }: ThemedProps) {
  return (
    <>
      {STEAM.map((path) => (
        <path
          key={path}
          d={path}
          fill="none"
          stroke={theme.surface}
          strokeWidth="4"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
      ))}
    </>
  );
}

export function HeroCoffeeCup({ theme }: ThemedProps) {
  return (
    <svg viewBox="0 0 176 276" className="size-full">
      <Scene theme={theme} />
      <Beans theme={theme} />
      <Saucer theme={theme} />
      <Mug theme={theme} />
      <Steam theme={theme} />
    </svg>
  );
}
