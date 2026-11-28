import { useStopZoom } from "../hooks/useStopZoom";
import { PixelKitStagePublic } from "./stage";

export function PublicView() {
  useStopZoom();

  return (
    <div
      id="pixel-app"
      className="bg-bg h-full w-full overflow-hidden flex flex-col z-100 rounded-xl"
    >
      <div className="grid grid-cols-[1fr] bg-black w-full overflow-hidden relative h-full rounded-[12px]">
        <PixelKitStagePublic />
      </div>
    </div>
  );
}
