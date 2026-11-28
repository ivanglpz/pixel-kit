import { useRef } from "react";
import { useNativeRenderer } from "./useNativeRenderer";

export function NativeStage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useNativeRenderer(containerRef);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
    />
  );
}
