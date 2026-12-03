import { useAssetUploads, type UploadFailure } from "@/features/assets";
import { ASSET_MAX_FILES_PER_BATCH } from "@/domain/assets";
import { useContext, useEffect, useEffectEvent, type RefObject } from "react";
import { toast } from "sonner";
import { v4 as createId } from "uuid";
import { registerCanvasContainer } from "../bridge/canvas-view";
import { CoreContext } from "../bridge/CoreContext";
import {
  createSelectedComponent,
  detachSelectedInstance,
  insertComponentAt,
} from "../bridge/component-actions";
import { insertImageAt, toAssetImageRef } from "../bridge/insert-image";
import { editorClipboard, editorSessions } from "../bridge/registry";
import { createInputController } from "../core/interaction/controller";
import type { EditorCore } from "../core/session";
import type { Point } from "../core/types";
import { useAccountGate } from "../hooks/useAccountGate";
import { useLeftSidebarTab } from "../hooks/useLeftSidebarTab";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { CREATE_DEFAULTS } from "./defaults";
import { attachDropInput } from "./drop-input";
import { attachKeyboardInput } from "./keyboard-input";
import { attachPointerInput } from "./pointer-input";
import { useTranslations } from "next-intl";

type UploadToastId = string | number;

interface CanvasInputOptions {
  readonly isPanDraggable: boolean;
  readonly canEdit: boolean;
  readonly createComponent: () => void;
  readonly uploadImages: (files: readonly File[], at: Point) => void;
}

function useUploadToasts() {
  const t = useTranslations("assets.uploads");
  const { tab } = useLeftSidebarTab();

  const begin = (files: readonly File[]) =>
    new Map<File, UploadToastId>(
      tab === "assets"
        ? []
        : files
            .slice(0, ASSET_MAX_FILES_PER_BATCH)
            .map((file) => [
              file,
              toast.loading(t("uploadingToast", { name: file.name })),
            ]),
    );

  const notifyUploaded = (
    toastId: UploadToastId,
    wasInserted: boolean,
    fileName: string,
  ) =>
    toast.success(wasInserted ? t("inserted") : t("savedToAssets"), {
      id: toastId,
      description: fileName,
    });

  const notifyFailed = (
    toastId: UploadToastId,
    failure: UploadFailure,
    fileName: string,
  ) =>
    toast.error(t(`failures.${failure}`), {
      id: toastId,
      description: fileName,
    });

  return { begin, notifyUploaded, notifyFailed };
}

function useUploadHandler(projectId: string | null) {
  const toasts = useUploadToasts();
  const { enqueue } = useAssetUploads(projectId);
  const { runOrGate } = useAccountGate();

  return (files: readonly File[], at: Point) =>
    runOrGate("upload", () => {
      if (projectId === null) return;
      const originProjectId = projectId;
      const toastIds = toasts.begin(files);
      enqueue(files, {
        onUploaded: (asset, file) => {
          const session = editorSessions.get(originProjectId);
          if (session !== null) {
            insertImageAt(session, toAssetImageRef(asset), at);
          }
          const toastId = toastIds.get(file);
          if (toastId === undefined) return;
          toasts.notifyUploaded(toastId, session !== null, file.name);
        },
        onFailed: (failure, file) => {
          const toastId = toastIds.get(file);
          if (toastId === undefined) return;
          toasts.notifyFailed(toastId, failure, file.name);
        },
      });
    });
}

function attachDropIfAllowed(
  container: HTMLDivElement,
  core: EditorCore,
  options: CanvasInputOptions,
): (() => void) | null {
  if (!options.canEdit || options.isPanDraggable) return null;
  return attachDropInput(container, core, {
    uploadFiles: options.uploadImages,
    insertImage: (image, at) => insertImageAt(core, image, at),
    insertComponent: (componentId, at) =>
      insertComponentAt(core, componentId, at),
  });
}

function attachCanvasInput(
  container: HTMLDivElement,
  core: EditorCore,
  options: CanvasInputOptions,
): () => void {
  const { isPanDraggable, canEdit } = options;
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
    components: canEdit
      ? {
          createComponent: options.createComponent,
          detachInstance: () => detachSelectedInstance(core),
        }
      : null,
    uploadImages: canEdit ? options.uploadImages : null,
  });
  const detachDrop = attachDropIfAllowed(container, core, options);

  return () => {
    unregisterView();
    detachPointer();
    detachKeyboard();
    detachDrop?.();
  };
}

export function useCanvasInput(
  containerRef: RefObject<HTMLDivElement | null>,
  isPanDraggable: boolean,
  canEdit: boolean,
) {
  const tComponents = useTranslations("editor.components");
  const core = useContext(CoreContext);
  const upload = useUploadHandler(useRouteProjectId());

  const uploadImages = useEffectEvent((files: readonly File[], at: Point) =>
    upload(files, at),
  );

  const createComponent = useEffectEvent(() => {
    if (core !== null) createSelectedComponent(core, tComponents("pageName"));
  });

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || core === null) return;
    return attachCanvasInput(container, core, {
      isPanDraggable,
      canEdit,
      createComponent: () => createComponent(),
      uploadImages: (files, at) => uploadImages(files, at),
    });
  }, [containerRef, core, isPanDraggable, canEdit]);
}
