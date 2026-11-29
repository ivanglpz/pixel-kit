import { useAssetUploads } from "@/hooks/useAssetUploads";
import { ASSET_MAX_FILES_PER_BATCH } from "@/utils/assets";
import { UPLOAD_FAILURE_MESSAGES } from "@/utils/assetUploads";
import { useContext, useEffect, useEffectEvent, type RefObject } from "react";
import { toast } from "sonner";
import { v4 as createId } from "uuid";
import { registerCanvasContainer } from "../bridge/canvas-view";
import { CoreContext } from "../bridge/CoreContext";
import { insertImageAt, toAssetImageRef } from "../bridge/insert-image";
import { editorClipboard, editorSessions } from "../bridge/registry";
import { createInputController } from "../core/interaction/controller";
import type { ImageRef, Point } from "../core/types";
import { useCanEditProject } from "../hooks/useCanEditProject";
import { useLeftSidebarTab } from "../hooks/useLeftSidebarTab";
import { useRouteProjectId } from "../hooks/useRouteProjectId";
import { CREATE_DEFAULTS } from "./defaults";
import { attachDropInput } from "./drop-input";
import { attachKeyboardInput } from "./keyboard-input";
import { attachPointerInput } from "./pointer-input";

type UploadToastId = string | number;

const INSERTED_MESSAGE = "Image added to the canvas and to Assets";
const UPLOADED_TO_ASSETS_MESSAGE = "Image saved to the project's Assets";

export function useCanvasInput(
  containerRef: RefObject<HTMLDivElement | null>,
  isPanDraggable: boolean,
) {
  const core = useContext(CoreContext);

  const projectId = useRouteProjectId();

  const canEdit = useCanEditProject(projectId);

  const { enqueue } = useAssetUploads(projectId);

  const { tab } = useLeftSidebarTab();

  const uploadImages = useEffectEvent((files: readonly File[], at: Point) => {
    if (projectId === null) return;
    const originProjectId = projectId;
    const toastIds = new Map<File, UploadToastId>(
      tab === "assets"
        ? []
        : files
            .slice(0, ASSET_MAX_FILES_PER_BATCH)
            .map((file) => [file, toast.loading(`Uploading ${file.name}...`)]),
    );
    enqueue(files, {
      onUploaded: (asset, file) => {
        const session = editorSessions.get(originProjectId);
        if (session !== null) {
          insertImageAt(session, toAssetImageRef(asset), at);
        }
        const toastId = toastIds.get(file);
        if (toastId === undefined) return;
        toast.success(
          session === null ? UPLOADED_TO_ASSETS_MESSAGE : INSERTED_MESSAGE,
          { id: toastId, description: file.name },
        );
      },
      onFailed: (failure, file) => {
        const toastId = toastIds.get(file);
        if (toastId === undefined) return;
        toast.error(UPLOAD_FAILURE_MESSAGES[failure], {
          id: toastId,
          description: file.name,
        });
      },
    });
  });

  const insertImage = useEffectEvent((image: ImageRef, at: Point) => {
    if (core !== null) insertImageAt(core, image, at);
  });

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || core === null) return;

    const controller = createInputController(core, {
      createId,
      defaults: CREATE_DEFAULTS,
      isReadOnly: isPanDraggable,
      clipboard: editorClipboard,
    });

    const unregisterView = registerCanvasContainer(core, container);
    const detachPointer = attachPointerInput(
      container,
      core,
      controller,
      isPanDraggable,
    );
    const detachKeyboard = attachKeyboardInput(container, core, controller, {
      isReadOnly: isPanDraggable,
      uploadImages: canEdit ? (files, at) => uploadImages(files, at) : null,
    });
    const detachDrop =
      canEdit && !isPanDraggable
        ? attachDropInput(container, core, {
            uploadFiles: (files, at) => uploadImages(files, at),
            insertImage: (image, at) => insertImage(image, at),
          })
        : null;

    return () => {
      unregisterView();
      detachPointer();
      detachKeyboard();
      detachDrop?.();
    };
  }, [containerRef, core, isPanDraggable, canEdit]);
}
