import { useContext, useEffect, useEffectEvent, type RefObject } from "react";
import { v4 as createId } from "uuid";
import { CoreContext } from "../bridge/CoreContext";
import { editorClipboard } from "../bridge/registry";
import { createInputController } from "../core/interaction/controller";
import { useRouteProjectId } from "../hooks/useRouteProjectId";
import { useUploadPhoto } from "../hooks/useUploadPhoto";
import { CREATE_DEFAULTS } from "./defaults";
import { attachKeyboardInput } from "./keyboard-input";
import { attachPointerInput } from "./pointer-input";
import { uploadPastedImage } from "./upload-image";

export function useCanvasInput(
  containerRef: RefObject<HTMLDivElement | null>,
  isPanDraggable: boolean,
) {
  const core = useContext(CoreContext);

  const projectId = useRouteProjectId();

  const uploadPhoto = useUploadPhoto(projectId);

  const uploadImage = useEffectEvent((file: File) =>
    uploadPastedImage(file, uploadPhoto.mutateAsync),
  );

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || core === null) return;

    const controller = createInputController(core, {
      createId,
      defaults: CREATE_DEFAULTS,
      isReadOnly: isPanDraggable,
      clipboard: editorClipboard,
    });

    const detachPointer = attachPointerInput(
      container,
      core,
      controller,
      isPanDraggable,
    );
    const detachKeyboard = attachKeyboardInput(container, core, controller, {
      isReadOnly: isPanDraggable,
      uploadImage: (file) => uploadImage(file),
    });

    return () => {
      detachPointer();
      detachKeyboard();
    };
  }, [containerRef, core, isPanDraggable]);
}
