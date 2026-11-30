import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { ANALYTICS_NO_RAGECLICK_CLASS } from "@/utils/analytics";
import { Maximize, Minus, Plus } from "lucide-react";
import { useCanvasZoom } from "../bridge/useCanvasZoom";
import { MAX_SCALE, MIN_SCALE } from "../core/viewport";
import { useTranslations } from "next-intl";

const ZOOM_PRESETS = [0.5, 1, 2] as const;
const FIT_SHORTCUT = "⇧1";
const SCALE_TOLERANCE = 1.001;

function formatZoom(scale: number): string {
  return `${Math.round(scale * 100)}%`;
}

export function PublicZoomControls() {
  const t = useTranslations("editor.zoom");
  const { scale, fit, zoomTo, zoomStep } = useCanvasZoom();

  if (scale === null) return null;

  return (
    <div
      role="toolbar"
      aria-label={t("label")}
      className="absolute right-3 bottom-3 z-10 flex items-center gap-0.5 rounded-lg border border-edge bg-panel p-1 text-text shadow-sm"
    >
      <IconButton
        aria-label={t("out")}
        className={ANALYTICS_NO_RAGECLICK_CLASS}
        tooltipSide="top"
        disabled={scale <= MIN_SCALE * SCALE_TOLERANCE}
        onClick={() => zoomStep("out")}
      >
        <Minus />
      </IconButton>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            aria-label={t("level", { zoom: formatZoom(scale) })}
            className="h-7 w-14 px-0 text-xs tabular-nums text-text hover:bg-field-hover dark:hover:bg-field-hover"
          >
            {formatZoom(scale)}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-44 rounded-lg">
          {ZOOM_PRESETS.map((preset) => (
            <DropdownMenuItem
              key={preset}
              className="text-xs"
              onSelect={() => zoomTo(preset)}
            >
              {t("to", { zoom: formatZoom(preset) })}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-xs" onSelect={fit}>
            {t("fit")}
            <DropdownMenuShortcut>{FIT_SHORTCUT}</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <IconButton
        aria-label={t("in")}
        className={ANALYTICS_NO_RAGECLICK_CLASS}
        tooltipSide="top"
        disabled={scale >= MAX_SCALE / SCALE_TOLERANCE}
        onClick={() => zoomStep("in")}
      >
        <Plus />
      </IconButton>
      <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-edge" />
      <IconButton
        aria-label={t("fit")}
        shortcut={FIT_SHORTCUT}
        tooltipSide="top"
        onClick={fit}
      >
        <Maximize />
      </IconButton>
    </div>
  );
}
