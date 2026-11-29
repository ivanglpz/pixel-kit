/* eslint-disable @next/next/no-img-element -- asset thumbnails come from the storage provider, a host next.config does not allow-list for next/image */
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/utils/format-bytes";
import type { DragEvent } from "react";

interface AssetTileProps {
  readonly name: string;
  readonly thumbnailUrl: string;
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly label: string;
  readonly isPressed: boolean | null;
  readonly isHighlighted: boolean;
  readonly onActivate: (() => void) | null;
  readonly onDoubleActivate: (() => void) | null;
  readonly onDragStart: ((event: DragEvent<HTMLButtonElement>) => void) | null;
}

export function AssetTile({
  name,
  thumbnailUrl,
  width,
  height,
  sizeBytes,
  label,
  isPressed,
  isHighlighted,
  onActivate,
  onDoubleActivate,
  onDragStart,
}: AssetTileProps) {
  return (
    <div className="group relative min-w-0">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            aria-pressed={isPressed === null ? undefined : isPressed}
            draggable={onDragStart !== null}
            onClick={() => onActivate?.()}
            onDoubleClick={() => onDoubleActivate?.()}
            onDragStart={(event) => onDragStart?.(event)}
            className="flex w-full min-w-0 flex-col rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <span
              className={cn(
                "relative aspect-square w-full overflow-hidden rounded-md border border-edge bg-field transition-colors duration-100 group-hover:bg-field-hover motion-reduce:transition-none",
                isPressed === true && "ring-2 ring-brand",
              )}
            >
              <img
                src={thumbnailUrl}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                className="size-full object-contain"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 bg-brand-soft transition-opacity duration-300 motion-reduce:hidden",
                  isHighlighted ? "opacity-100" : "opacity-0",
                )}
              />
            </span>
            <span title={name} className="mt-1 truncate text-2xs text-subtle">
              {name}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent className="tabular-nums">
          {`${width} × ${height} · ${formatBytes(sizeBytes)}`}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
