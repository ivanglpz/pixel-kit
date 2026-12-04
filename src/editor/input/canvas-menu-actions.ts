import { getCurrentPage } from "../core/document";
import type { ArrangeDirection } from "../core/interaction/canvas-menu";
import type { ClipboardStore } from "../core/interaction/clipboard";
import { createInputController } from "../core/interaction/controller";
import type { EditorCore } from "../core/session";
import { CREATE_DEFAULTS } from "./defaults";
import { toPointerInput } from "./pointer";

export interface CanvasMenuOptions {
  readonly createId: () => string;
  readonly isReadOnly: boolean;
  readonly clipboard: ClipboardStore;
  readonly writeSystemClipboard: (token: string) => void;
}

export interface CanvasMenuActions {
  readonly contextMenuAt: (event: MouseEvent, container: HTMLElement) => void;
  readonly copy: () => void;
  readonly cut: () => void;
  readonly paste: () => void;
  readonly canPaste: () => boolean;
  readonly duplicate: () => void;
  readonly group: () => void;
  readonly arrange: (direction: ArrangeDirection) => void;
  readonly selectAll: () => void;
  readonly deleteSelection: () => void;
}

export function createCanvasMenuActions(
  core: EditorCore,
  options: CanvasMenuOptions,
): CanvasMenuActions {
  const { clipboard, writeSystemClipboard } = options;
  const controller = createInputController(core, {
    createId: options.createId,
    defaults: CREATE_DEFAULTS,
    isReadOnly: options.isReadOnly,
    clipboard,
  });

  const share = (token: string | null) => {
    if (token !== null) writeSystemClipboard(token);
  };

  return {
    contextMenuAt: (event, container) => {
      const page = getCurrentPage(core.getSnapshot().doc);
      if (page === null) return;
      controller.contextMenu(toPointerInput(event, container, page.viewport));
    },
    copy: () => share(controller.copy()),
    cut: () => share(controller.cut()),
    paste: () => {
      const entry = clipboard.get();
      if (entry !== null) controller.paste(entry.token);
    },
    canPaste: () => clipboard.get() !== null,
    duplicate: controller.duplicate,
    group: controller.group,
    arrange: controller.arrange,
    selectAll: controller.selectAll,
    deleteSelection: controller.deleteSelection,
  };
}
