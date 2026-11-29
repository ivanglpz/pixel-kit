import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { CollaboratorCursor } from "./CollaboratorCursor";
import { Floating } from "./Floating";

const SELECTION = { x: 392, y: 300, width: 240, height: 160 } as const;
const HANDLE_SIZE = 9;
const TYPE_SAMPLE = "Aa";
const SELECTION_CORNERS = [
  [SELECTION.x, SELECTION.y],
  [SELECTION.x + SELECTION.width, SELECTION.y],
  [SELECTION.x, SELECTION.y + SELECTION.height],
  [SELECTION.x + SELECTION.width, SELECTION.y + SELECTION.height],
] as const;

export function CanvasScene() {
  const t = useTranslations("landing.mock");

  return (
    <svg
      viewBox="0 0 960 720"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
    >
      <g className="max-lg:hidden">
        <text x={150} y={128} fontSize={13} className="fill-muted-foreground">
          {t("frameLabel")}
        </text>
      </g>
      <rect
        x={150}
        y={140}
        width={580}
        height={420}
        rx={12}
        className="fill-card stroke-border"
        strokeWidth={1}
      />
      <circle cx={190} cy={180} r={10} className="fill-foreground/80" />
      <rect
        x={214}
        y={174}
        width={70}
        height={12}
        rx={6}
        className="fill-muted"
      />
      <rect
        x={560}
        y={170}
        width={46}
        height={18}
        rx={9}
        className="fill-muted"
      />
      <rect
        x={616}
        y={170}
        width={86}
        height={18}
        rx={9}
        className="fill-foreground/85"
      />
      <text
        x={184}
        y={292}
        fontSize={76}
        fontWeight={700}
        letterSpacing={-2}
        className="fill-foreground"
      >
        {TYPE_SAMPLE}
      </text>
      <rect
        x={186}
        y={318}
        width={150}
        height={10}
        rx={5}
        className="fill-muted"
      />
      <rect
        x={186}
        y={338}
        width={112}
        height={10}
        rx={5}
        className="fill-muted"
      />
      <line
        x1={SELECTION.x + SELECTION.width / 2}
        y1={120}
        x2={SELECTION.x + SELECTION.width / 2}
        y2={600}
        className="stroke-chart-5"
        strokeWidth={1}
        strokeDasharray="4 4"
        opacity={0.7}
      />
      <Floating delay={0} duration={7}>
        <rect
          x={SELECTION.x}
          y={SELECTION.y}
          width={SELECTION.width}
          height={SELECTION.height}
          rx={14}
          className="fill-brand"
          opacity={0.92}
        />
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
        >
          <rect
            x={SELECTION.x}
            y={SELECTION.y}
            width={SELECTION.width}
            height={SELECTION.height}
            className="fill-none stroke-brand"
            strokeWidth={1.5}
          />
          {SELECTION_CORNERS.map(([cornerX, cornerY]) => (
            <rect
              key={`${cornerX}-${cornerY}`}
              x={cornerX - HANDLE_SIZE / 2}
              y={cornerY - HANDLE_SIZE / 2}
              width={HANDLE_SIZE}
              height={HANDLE_SIZE}
              rx={2}
              className="fill-background stroke-brand"
              strokeWidth={1.5}
            />
          ))}
          <rect
            x={SELECTION.x + SELECTION.width / 2 - 40}
            y={SELECTION.y + SELECTION.height + 12}
            width={80}
            height={22}
            rx={5}
            className="fill-brand"
          />
          <text
            x={SELECTION.x + SELECTION.width / 2}
            y={SELECTION.y + SELECTION.height + 27}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            className="fill-on-brand tabular-nums"
          >
            240 × 160
          </text>
        </motion.g>
      </Floating>
      <Floating delay={0.4} duration={8}>
        <circle
          cx={712}
          cy={224}
          r={74}
          className="fill-chart-2"
          opacity={0.9}
        />
      </Floating>
      <Floating delay={0.8} duration={9}>
        <rect
          x={192}
          y={410}
          width={150}
          height={96}
          rx={28}
          className="fill-chart-4"
          opacity={0.9}
        />
      </Floating>
      <Floating delay={1.2} duration={6}>
        <polygon
          points="760,610 850,610 805,528"
          className="fill-chart-1"
          opacity={0.9}
        />
      </Floating>
      <Floating delay={1.6} duration={8.5}>
        <path
          d="M90 420 C 130 360, 170 470, 120 520 S 70 600, 128 640"
          className="fill-none stroke-chart-3"
          strokeWidth={6}
          strokeLinecap="round"
        />
      </Floating>
      <CollaboratorCursor
        name="Maya"
        fillClassName="fill-chart-1"
        path={{ x: [600, 690, 640, 600], y: [470, 250, 330, 470] }}
        duration={12}
      />
      <CollaboratorCursor
        name="Leo"
        fillClassName="fill-chart-2"
        path={{ x: [250, 300, 420, 250], y: [560, 450, 520, 560] }}
        duration={10}
        className="max-lg:hidden"
      />
    </svg>
  );
}
