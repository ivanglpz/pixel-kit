import { v4 as createId } from "uuid";
import { getCurrentPage } from "../core/document";
import type { InputController } from "../core/interaction/controller";
import { buildPastedSvg, buildPastedText } from "../core/interaction/external";
import { isClipboardToken } from "../core/interaction/clipboard";
import type { KeyInput } from "../core/interaction/shortcuts";
import type { EditorCore } from "../core/session";
import type { Point } from "../core/types";
import { screenToWorld } from "../core/viewport";
import { parsePastedSvg } from "./paste";

interface ComponentShortcuts {
  readonly createComponent: () => void;
  readonly detachInstance: () => void;
}

interface KeyboardOptions {
  readonly isReadOnly: boolean;
  readonly components: ComponentShortcuts | null;
  readonly uploadImages: ((files: readonly File[], at: Point) => void) | null;
}

const IGNORED_ANCESTORS =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-modal="true"]';

function isIgnoredTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.closest(IGNORED_ANCESTORS) !== null
  );
}

function toKeyInput(event: KeyboardEvent): KeyInput {
  return {
    key: event.key,
    code: event.code,
    shiftKey: event.shiftKey,
    altKey: event.altKey,
    isModifier: event.metaKey || event.ctrlKey,
  };
}

function hasTextSelection(): boolean {
  const selection = document.getSelection();
  return selection !== null && selection.toString() !== "";
}

interface KeyboardContext {
  readonly container: HTMLElement;
  readonly core: EditorCore;
  readonly controller: InputController;
  readonly options: KeyboardOptions;
}

function readViewSize(container: HTMLElement) {
  return { width: container.clientWidth, height: container.clientHeight };
}

function readViewCenter(context: KeyboardContext): Point {
  const page = getCurrentPage(context.core.getSnapshot().doc);
  const size = readViewSize(context.container);
  if (page === null) return { x: 0, y: 0 };
  return screenToWorld(page.viewport, {
    x: size.width / 2,
    y: size.height / 2,
  });
}

function runComponentShortcut(
  options: KeyboardOptions,
  event: KeyboardEvent,
): boolean {
  const { components } = options;
  const isCombo =
    (event.metaKey || event.ctrlKey) && event.altKey && !event.shiftKey;
  if (components === null || options.isReadOnly || !isCombo) return false;
  if (event.code === "KeyK") {
    components.createComponent();
    return true;
  }
  if (event.code === "KeyB") {
    components.detachInstance();
    return true;
  }
  return false;
}

function createKeyHandlers(context: KeyboardContext) {
  const { container, controller, options } = context;
  return {
    keydown: (event: KeyboardEvent) => {
      if (isIgnoredTarget(event.target) || event.isComposing) return;
      if (runComponentShortcut(options, event)) {
        event.preventDefault();
        return;
      }
      controller.setModifiers(event.shiftKey, event.altKey);
      if (controller.keyDown(toKeyInput(event), readViewSize(container))) {
        event.preventDefault();
      }
    },
    keyup: (event: KeyboardEvent) => {
      if (isIgnoredTarget(event.target) || event.isComposing) return;
      controller.setModifiers(event.shiftKey, event.altKey);
    },
  };
}

function writeClipboard(event: ClipboardEvent, token: string | null) {
  if (token === null || event.clipboardData === null) return;
  event.clipboardData.setData("text/plain", token);
  event.preventDefault();
}

function createClipboardHandlers(controller: InputController) {
  return {
    copy: (event: ClipboardEvent) => {
      if (isIgnoredTarget(event.target) || hasTextSelection()) return;
      writeClipboard(event, controller.copy());
    },
    cut: (event: ClipboardEvent) => {
      if (isIgnoredTarget(event.target) || hasTextSelection()) return;
      writeClipboard(event, controller.cut());
    },
  };
}

function insertText(controller: InputController, text: string, at: Point) {
  const id = createId();
  const svg = parsePastedSvg(text);
  controller.insertNodes([
    svg === null
      ? buildPastedText(id, text, at)
      : buildPastedSvg(id, { ...svg, name: `svg ${id.slice(0, 2)}` }, at),
  ]);
}

function pasteText(
  context: KeyboardContext,
  event: ClipboardEvent,
  text: string,
) {
  if (text === "") return;
  if (isClipboardToken(text)) {
    event.preventDefault();
    context.controller.paste(text);
    return;
  }
  if (context.core.getSnapshot().selectedIds.length > 0) return;
  event.preventDefault();
  insertText(context.controller, text, readViewCenter(context));
}

function createPasteHandler(context: KeyboardContext) {
  return (event: ClipboardEvent) => {
    const { clipboardData } = event;
    if (isIgnoredTarget(event.target) || clipboardData === null) return;
    const files = [...clipboardData.files];
    if (files.length > 0) {
      event.preventDefault();
      context.options.uploadImages?.(files, readViewCenter(context));
      return;
    }
    pasteText(context, event, clipboardData.getData("text").trim());
  };
}

export function attachKeyboardInput(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  options: KeyboardOptions,
): () => void {
  const context: KeyboardContext = { container, core, controller, options };
  const keys = createKeyHandlers(context);
  const clipboard = createClipboardHandlers(controller);
  const handlePaste = createPasteHandler(context);

  document.addEventListener("keydown", keys.keydown);
  document.addEventListener("keyup", keys.keyup);
  if (!options.isReadOnly) {
    document.addEventListener("copy", clipboard.copy);
    document.addEventListener("cut", clipboard.cut);
    document.addEventListener("paste", handlePaste);
  }

  return () => {
    document.removeEventListener("keydown", keys.keydown);
    document.removeEventListener("keyup", keys.keyup);
    document.removeEventListener("copy", clipboard.copy);
    document.removeEventListener("cut", clipboard.cut);
    document.removeEventListener("paste", handlePaste);
  };
}
