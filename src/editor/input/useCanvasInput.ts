import { useAssetUploads } from "@/features/assets";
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
import type { EditorCore } from "../core/session";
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
type UploadTranslator = ReturnType<typeof useTranslations<"assets.uploads">>;
type EnqueueUploads = ReturnType<typeof useAssetUploads>["enqueue"];

interface UploadRequest {
  readonly projectId: string;
  readonly showToasts: boolean;
  readonly enqueue: EnqueueUploads;
  readonly t: UploadTranslator;
  readonly files: readonly File[];
  readonly at: Point;
}

interface CanvasInputActions {
  readonly createComponent: () => void;
  readonly detachInstance: () => void;
  readonly uploadImages: (files: readonly File[], at: Point) => void;
  readonly insertImage: (image: ImageRef, at: Point) => void;
  readonly insertComponent: (componentId: string, at: Point) => void;
}

interface CanvasInputOptions {
  readonly isPanDraggable: boolean;
  readonly canEdit: boolean;
  readonly actions: CanvasInputActions;
}

interface UploadDeps {
  readonly runOrGate: ReturnType<typeof useAccountGate>["runOrGate"];
  readonly projectId: string | null;
  readonly tab: ReturnType<typeof useLeftSidebarTab>["tab"];
  readonly enqueue: EnqueueUploads;
  readonly t: UploadTranslator;
}

interface UploadGateRequest extends UploadDeps {
  readonly files: readonly File[];
  readonly at: Point;
}

function useUploadDeps(): UploadDeps {
  const t = useTranslations("assets.uploads");
  const projectId = useRouteProjectId();
  const { enqueue: startUploads } = useAssetUploads(projectId);
  const { tab } = useLeftSidebarTab();
  const { runOrGate } = useAccountGate();
  return { runOrGate, projectId, tab, enqueue: startUploads, t };
}

function createUploadToasts(request: UploadRequest): Map<File, UploadToastId> {
  const { files, showToasts, t } = request;
  return new Map<File, UploadToastId>(
    showToasts
      ? files
          .slice(0, ASSET_MAX_FILES_PER_BATCH)
          .map((file) => [
            file,
            toast.loading(t("uploadingToast", { name: file.name })),
          ])
      : [],
  );
}

function runUpload(request: UploadRequest) {
  const { projectId, enqueue, t, files, at } = request;
  const toastIds = createUploadToasts(request);
  enqueue(files, {
    onUploaded: (asset, file) => {
      const session = editorSessions.get(projectId);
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
}

const noop = () => undefined;

function requestUpload(request: UploadGateRequest) {
  const { runOrGate, projectId, tab, ...rest } = request;
  return runOrGate("upload", () => {
    if (projectId === null) return;
    runUpload({ ...rest, projectId, showToasts: tab !== "assets" });
  });
}

function createController(core: EditorCore, isPanDraggable: boolean) {
  return createInputController(core, {
    createId,
    defaults: CREATE_DEFAULTS,
    isReadOnly: isPanDraggable,
    clipboard: editorClipboard,
  });
}

function attachCanvasInput(
  container: HTMLDivElement | null,
  core: EditorCore | null,
  options: CanvasInputOptions,
): () => void {
  if (container === null || core === null) return noop;
  const { isPanDraggable, canEdit, actions } = options;
  const controller = createController(core, isPanDraggable);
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
          createComponent: actions.createComponent,
          detachInstance: actions.detachInstance,
        }
      : null,
    uploadImages: canEdit ? actions.uploadImages : null,
  });
  const detachDrop =
    canEdit && !isPanDraggable
      ? attachDropInput(container, core, {
          uploadFiles: actions.uploadImages,
          insertImage: actions.insertImage,
          insertComponent: actions.insertComponent,
        })
      : null;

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
  const uploadDeps = useUploadDeps();
  const uploadImages = useEffectEvent((files: readonly File[], at: Point) =>
    requestUpload({ ...uploadDeps, files, at }),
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
  useEffect(
    () =>
      attachCanvasInput(containerRef.current, core, {
        isPanDraggable,
        canEdit,
        actions: {
          createComponent: () => createComponent(),
          detachInstance: () => detachInstance(),
          uploadImages: (files, at) => uploadImages(files, at),
          insertImage: (image, at) => insertImage(image, at),
          insertComponent: (id, at) => insertComponent(id, at),
        },
      }),
    [containerRef, core, isPanDraggable, canEdit],
  );
}
