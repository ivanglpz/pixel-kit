import { DotGrid } from "@/features/marketing/components/canvas-art/DotGrid";
import { CURSOR_ARROW } from "@/features/marketing/components/canvas-art/CollaboratorCursor";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

interface Thumbnail {
  readonly x: number;
  readonly y: number;
  readonly fillClassName: string;
}

interface PictureProps extends Thumbnail {
  readonly id: string;
  readonly width: number;
  readonly height: number;
}

const THUMB_WIDTH = 64;
const THUMB_HEIGHT = 52;
const DRAGGED_INDEX = 3;
const DROP_AREA = { x: 266, y: 92, width: 178, height: 128 } as const;
const DRAG_TIMES = [0, 0.3, 0.4, 0.65, 0.9, 1];

const DRAGGED: Thumbnail = { x: 110, y: 134, fillClassName: "fill-chart-2" };

const THUMBNAILS: readonly Thumbnail[] = [
  { x: 36, y: 72, fillClassName: "fill-chart-1" },
  { x: 110, y: 72, fillClassName: "fill-chart-4" },
  { x: 36, y: 134, fillClassName: "fill-chart-3" },
  DRAGGED,
  { x: 36, y: 196, fillClassName: "fill-brand" },
  { x: 110, y: 196, fillClassName: "fill-chart-5" },
];

const WORKFLOW_POINTS = ["pointUpload", "pointTheme", "pointExport"] as const;

function mountainPoints(x: number, y: number, width: number, height: number) {
  return [
    [x, y + height],
    [x + width * 0.38, y + height * 0.5],
    [x + width * 0.6, y + height * 0.75],
    [x + width * 0.8, y + height * 0.58],
    [x + width, y + height],
  ]
    .map((point) => point.join(","))
    .join(" ");
}

function Picture({ id, x, y, width, height, fillClassName }: PictureProps) {
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={width} height={height} rx={8} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          className={fillClassName}
        />
        <circle
          cx={x + width * 0.28}
          cy={y + height * 0.3}
          r={Math.min(width, height) * 0.11}
          className="fill-background"
          opacity={0.75}
        />
        <polygon
          points={mountainPoints(x, y, width, height)}
          className="fill-foreground"
          opacity={0.18}
        />
      </g>
    </g>
  );
}

const DROP_LOOP = { duration: 6, repeat: Infinity, times: DRAG_TIMES };

function SidebarThumbnails() {
  return (
    <>
      {THUMBNAILS.map((thumbnail, index) => (
        <g
          key={`${thumbnail.x}-${thumbnail.y}`}
          opacity={index === DRAGGED_INDEX ? 0.35 : 1}
        >
          <Picture
            id={`asset-thumb-${index}`}
            {...thumbnail}
            width={THUMB_WIDTH}
            height={THUMB_HEIGHT}
          />
        </g>
      ))}
    </>
  );
}

function UploadButton() {
  const t = useTranslations("landing.workflow");

  return (
    <>
      <rect
        x={36}
        y={258}
        width={138}
        height={22}
        rx={6}
        className="fill-brand-soft"
      />
      <text
        x={105}
        y={273}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        className="fill-brand"
      >
        {t("upload")}
      </text>
    </>
  );
}

function AssetsSidebar() {
  const t = useTranslations("landing.workflow");

  return (
    <>
      <rect
        x={20}
        y={28}
        width={170}
        height={264}
        rx={14}
        className="fill-card stroke-border"
      />
      <text
        x={36}
        y={56}
        fontSize={12}
        fontWeight={600}
        className="fill-foreground"
      >
        {t("assets")}
      </text>
      <UploadButton />
      <SidebarThumbnails />
    </>
  );
}

function HeroSkeleton() {
  return (
    <>
      <rect
        x={266}
        y={234}
        width={110}
        height={10}
        rx={5}
        className="fill-muted"
      />
      <rect
        x={266}
        y={252}
        width={76}
        height={10}
        rx={5}
        className="fill-muted"
      />
    </>
  );
}

function HeroCard() {
  const t = useTranslations("landing.workflow");

  return (
    <>
      <rect
        x={250}
        y={40}
        width={210}
        height={240}
        rx={14}
        className="fill-card stroke-border"
      />
      <text x={266} y={68} fontSize={12} className="fill-muted-foreground">
        {t("hero")}
      </text>
      <HeroSkeleton />
      <rect
        {...DROP_AREA}
        rx={10}
        className="fill-brand/5 stroke-brand"
        strokeWidth={1.5}
        strokeDasharray="6 5"
      />
    </>
  );
}

function PlacedPicture({ reduceMotion }: { readonly reduceMotion: boolean }) {
  return (
    <motion.g
      initial={{ opacity: 1 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: [1, 1, 0, 0, 1, 1] }}
      transition={DROP_LOOP}
    >
      <Picture
        id="asset-placed"
        {...DROP_AREA}
        fillClassName={DRAGGED.fillClassName}
      />
    </motion.g>
  );
}

function DraggedPicture({ reduceMotion }: { readonly reduceMotion: boolean }) {
  const dropX = DROP_AREA.x + DROP_AREA.width / 2 - THUMB_WIDTH / 2 - DRAGGED.x;
  const dropY =
    DROP_AREA.y + DROP_AREA.height / 2 - THUMB_HEIGHT / 2 - DRAGGED.y;

  return (
    <motion.g
      className="motion-reduce:hidden"
      initial={{ x: 0, y: 0, opacity: 0 }}
      animate={
        reduceMotion
          ? { opacity: 0 }
          : {
              x: [0, 0, 0, 70, dropX, dropX],
              y: [0, 0, 0, -70, dropY, dropY],
              opacity: [0, 0, 1, 1, 1, 0],
            }
      }
      transition={DROP_LOOP}
    >
      <g className="drop-shadow-lg">
        <Picture
          id="asset-dragged"
          {...DRAGGED}
          width={THUMB_WIDTH}
          height={THUMB_HEIGHT}
        />
      </g>
      <path
        d={CURSOR_ARROW}
        transform={`translate(${DRAGGED.x + 40} ${DRAGGED.y + 30})`}
        className="fill-foreground stroke-background"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </motion.g>
  );
}

function AssetsIllustration() {
  const reduceMotion = useReducedMotion() === true;

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-2xl border border-border bg-muted/40"
    >
      <DotGrid />
      <svg viewBox="0 0 480 320" className="relative block w-full">
        <AssetsSidebar />
        <HeroCard />
        <PlacedPicture reduceMotion={reduceMotion} />
        <DraggedPicture reduceMotion={reduceMotion} />
      </svg>
    </div>
  );
}

export function HomeWorkflow() {
  const t = useTranslations("landing.workflow");

  return (
    <section
      id="workflow"
      aria-labelledby="workflow-title"
      className="scroll-mt-20 py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-sm font-medium text-brand">{t("eyebrow")}</p>
          <h2
            id="workflow-title"
            className="mt-2 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            {t("title")}
          </h2>
          <p className="mt-4 max-w-lg text-lg text-pretty text-muted-foreground">
            {t("description")}
          </p>
          <ul className="mt-8 flex flex-col gap-3">
            {WORKFLOW_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 text-foreground"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft">
                  <Check aria-hidden="true" className="size-3 text-brand" />
                </span>
                <span className="text-sm sm:text-base">{t(point)}</span>
              </li>
            ))}
          </ul>
        </div>
        <AssetsIllustration />
      </div>
    </section>
  );
}
