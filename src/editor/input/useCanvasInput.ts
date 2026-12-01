import { useAssetUploads } from "@/features/assets";
import { ASSET_MAX_FILES_PER_BATCH } from "@/domain/assets";
import { useContext, useEffect, useEffectEvent, type RefObject } from "react";
import { toast } from "sonner";
import { v4 as createId } from "uuid";
import { registerCanvasContainer } from "../bridge/canvas-view";
import { CoreContext } from "../bridge/CoreContext";
import { FEATURES } from "@/config/features";
import {
  createSelectedComponent,
  detachSelectedInstance,
  insertComponentAt,
} from "../bridge/component-actions";
import { insertImageAt, toAssetImageRef } from "../bridge/insert-image";
import { editorClipboard, editorSessions } from "../bridge/registry";
import { createInputController } from "../core/interaction/controller";
import type { ImageRef, Point } from "../core/types";
import { useAccountGate } from "../hooks/useAccountGate";
import { useLeftSidebarTab } from "../hooks/useLeftSidebarTab";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { CREATE_DEFAULTS } from "./defaults";
import { attachDropInput } from "./drop-input";
import { attachKeyboardInput } from "./keyboard-input";
import { attachPointerInput } from "./pointer-input";
import { useTranslations } from "next-intl";

type UploadToastId = string | number;

export function useCanvasInput(
  containerRef: RefObject<HTMLDivElement | null>,
  isPanDraggable: boolean,
  canEdit: boolean,
) {
  const t = useTranslations("assets.uploads");
  const tComponents = useTranslations("editor.components");
  const core = useContext(CoreContext);

  const projectId = useRouteProjectId();

  const { enqueue } = useAssetUploads(projectId);

  const { tab } = useLeftSidebarTab();
  const { runOrGate } = useAccountGate();

  const uploadImages = useEffectEvent((files: readonly File[], at: Point) =>
    runOrGate("upload", () => {
      if (projectId === null) return;
      const originProjectId = projectId;
      const toastIds = new Map<File, UploadToastId>(
        tab === "assets"
          ? []
          : files
              .slice(0, ASSET_MAX_FILES_PER_BATCH)
              .map((file) => [
                file,
                toast.loading(t("uploadingToast", { name: file.name })),
              ]),
      );
      enqueue(files, {
        onUploaded: (asset, file) => {
          const session = editorSessions.get(originProjectId);
          if (session !== null) {
            insertImageAt(session, toAssetImageRef(asset), at);
          }
          const toastId = toastIds.get(file);
          if (toastId === undefined) return;
          toast.success(session === null ? t("savedToAssets") : t("inserted"), {
            id: toastId,
            description: file.name,
          });
        },
        onFailed: (failure, file) => {
          const toastId = toastIds.get(file);
          if (toastId === undefined) return;
          toast.error(t(`failures.${failure}`), {
            id: toastId,
            description: file.name,
          });
        },
      });
    }),
  );

  const insertImage = useEffectEvent((image: ImageRef, at: Point) => {
    if (core !== null) insertImageAt(core, image, at);
  });

  const createComponent = useEffectEvent(() => {
    if (core !== null) createSelectedComponent(core, tComponents("pageName"));
  });

  const detachInstance = useEffectEvent(() => {
    if (core !== null) detachSelectedInstance(core);
  });

  const insertComponent = useEffectEvent((componentId: string, at: Point) => {
    if (core !== null) insertComponentAt(core, componentId, at);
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
      components:
        canEdit && FEATURES.designComponents
          ? {
              createComponent: () => createComponent(),
              detachInstance: () => detachInstance(),
            }
          : null,
      uploadImages: canEdit ? (files, at) => uploadImages(files, at) : null,
    });
    const detachDrop =
      canEdit && !isPanDraggable
        ? attachDropInput(container, core, {
            uploadFiles: (files, at) => uploadImages(files, at),
            insertImage: (image, at) => insertImage(image, at),
            insertComponent: FEATURES.designComponents
              ? (componentId, at) => insertComponent(componentId, at)
              : null,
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
