import dynamic from "next/dynamic";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ActiveCoreProvider } from "./bridge/ActiveCoreProvider";
import useBrowser from "./hooks/useBrowser";
import { useProjectSession } from "./hooks/useProjectSession";
import { useRouteProjectId } from "./hooks/useRouteProjectId";
import useStopZoom from "./hooks/useStopZoom";
import { NativeStage } from "./canvas/NativeStage";
import { Autosave } from "./components/Autosave";
import { Button } from "./components/button";
import { Loading } from "./components/loading";
import { ThumbnailSync } from "./components/ThumbnailSync";
import { PixelKitStagePublic } from "./public/stage";
import { SidebarLeft } from "./sidebar/sidebar.left";
import { RightSidebar } from "./sidebar/right/RightSidebar";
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

  const projectId = useRouteProjectId();
  const project = useProjectSession(projectId);

  if (project.isError) {
    return (
      <div
        id="pixel-app"
        className="bg-bg h-full w-full flex flex-col items-center justify-center gap-3"
      >
        <p className="text-[length:small]">
          The project couldn&apos;t be loaded
        </p>
        <Button.Primary onClick={() => project.refetch()}>Retry</Button.Primary>
      </div>
    );
  }

  return (
    <div
      id="pixel-app"
      className="bg-bg h-full w-full overflow-hidden flex flex-col"
    >
      <ActiveCoreProvider
        projectId={projectId}
        fallback={
          <div className="flex w-full h-full items-center justify-center">
            <Loading />
          </div>
        }
      >
        <Autosave />
        <ThumbnailSync key={projectId} />
        <TooltipProvider>
          <div className="grid grid-cols-[240px_1fr_256px] bg-black w-full overflow-hidden relative h-full">
            <SidebarLeft />
            <section className="grid grid-cols-[auto_1fr] relative overflow-hidden">
              <div>
                <Tools />
              </div>
              <NativeStage isPanDraggable={false} />
            </section>
            <RightSidebar />
          </div>
        </TooltipProvider>
      </ActiveCoreProvider>
    </div>
  );
};
const ComponentApp = dynamic(Promise.resolve(PixelEditor), {
  ssr: false,
});

export default ComponentApp;
