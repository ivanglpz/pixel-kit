import dynamic from "next/dynamic";
import { ActiveCoreProvider } from "./bridge/ActiveCoreProvider";
import useBrowser from "./hooks/useBrowser";
import useStopZoom from "./hooks/useStopZoom";
import { useTimerAutoSave } from "./hooks/useTimerAutoSave";
import { AllLayers } from "./layers/root.layers";
import { LayerPublicShapes } from "./public/layers/shapes";
import { PixelKitStagePublic } from "./public/stage";
import { SidebarLeft } from "./sidebar/sidebar.left";
import SidebarRight from "./sidebar/sidebar.right";
import PxStage from "./stage";

const PixelKitPublic = () => {
  useStopZoom();

  return (
    <div
      id="pixel-app"
      className="bg-bg h-full w-full overflow-hidden flex flex-col z-100"
      style={{
        borderRadius: 12,
      }}
    >
      <div className="grid grid-cols-[1fr] bg-black w-full overflow-hidden relative h-full rounded-[12px]">
        <PixelKitStagePublic>
          <LayerPublicShapes />
        </PixelKitStagePublic>
      </div>
    </div>
  );
};
export const PixelKitPublicApp = dynamic(Promise.resolve(PixelKitPublic), {
  ssr: false,
});

const PixelEditor = () => {
  useStopZoom();
  useBrowser();
  useTimerAutoSave();
  return (
    <div
      id="pixel-app"
      className="bg-bg h-full w-full overflow-hidden flex flex-col"
    >
      <div className="grid grid-cols-[240px_1fr_240px] bg-black w-full overflow-hidden relative h-full">
        <ActiveCoreProvider fallback={<div />}>
          <SidebarLeft />
        </ActiveCoreProvider>
        <PxStage>
          <AllLayers />
        </PxStage>
        <SidebarRight />
      </div>
    </div>
  );
};
const ComponentApp = dynamic(Promise.resolve(PixelEditor), {
  ssr: false,
});

export default ComponentApp;
