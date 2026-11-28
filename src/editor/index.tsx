import dynamic from "next/dynamic";
import { ActiveCoreProvider } from "./bridge/ActiveCoreProvider";
import useBrowser from "./hooks/useBrowser";
import useStopZoom from "./hooks/useStopZoom";
import { NativeStage } from "./canvas/NativeStage";
import { Loading } from "./components/loading";
import { PixelKitStagePublic } from "./public/stage";
import { SidebarLeft } from "./sidebar/sidebar.left";
import { SidebarRight } from "./sidebar/sidebar.right";
import { Tools } from "./sidebar/Tools";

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
        <PixelKitStagePublic />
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
  return (
    <div
      id="pixel-app"
      className="bg-bg h-full w-full overflow-hidden flex flex-col"
    >
      <ActiveCoreProvider
        fallback={
          <div className="flex w-full h-full items-center justify-center">
            <Loading />
          </div>
        }
      >
        <div className="grid grid-cols-[240px_1fr_240px] bg-black w-full overflow-hidden relative h-full">
          <SidebarLeft />
          <section className="grid grid-cols-[auto_1fr] relative overflow-hidden">
            <div>
              <Tools />
            </div>
            <NativeStage />
          </section>
          <SidebarRight />
        </div>
      </ActiveCoreProvider>
    </div>
  );
};
const ComponentApp = dynamic(Promise.resolve(PixelEditor), {
  ssr: false,
});

export default ComponentApp;
