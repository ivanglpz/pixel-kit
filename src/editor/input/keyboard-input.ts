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

export function attachKeyboardInput(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  options: KeyboardOptions,
): () => void {
  const viewSize = () => ({
    width: container.clientWidth,
    height: container.clientHeight,
  });

  const viewCenter = (): Point => {
    const page = getCurrentPage(core.getSnapshot().doc);
    const size = viewSize();
    if (page === null) return { x: 0, y: 0 };
    return screenToWorld(page.viewport, {
      x: size.width / 2,
      y: size.height / 2,
    });
  };

  const runComponentShortcut = (event: KeyboardEvent): boolean => {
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
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isIgnoredTarget(event.target) || event.isComposing) return;
    if (runComponentShortcut(event)) {
      event.preventDefault();
      return;
    }
    controller.setModifiers(event.shiftKey, event.altKey);
    if (controller.keyDown(toKeyInput(event), viewSize())) {
      event.preventDefault();
    }
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    if (isIgnoredTarget(event.target) || event.isComposing) return;
    controller.setModifiers(event.shiftKey, event.altKey);
  };

  const writeClipboard = (event: ClipboardEvent, token: string | null) => {
    if (token === null || event.clipboardData === null) return;
    event.clipboardData.setData("text/plain", token);
    event.preventDefault();
  };

  const handleCopy = (event: ClipboardEvent) => {
    if (isIgnoredTarget(event.target) || hasTextSelection()) return;
    writeClipboard(event, controller.copy());
  };

  const handleCut = (event: ClipboardEvent) => {
    if (isIgnoredTarget(event.target) || hasTextSelection()) return;
    writeClipboard(event, controller.cut());
  };

  const insertText = (text: string, at: Point) => {
    const id = createId();
    const svg = parsePastedSvg(text);
    controller.insertNodes([
      svg === null
        ? buildPastedText(id, text, at)
        : buildPastedSvg(id, { ...svg, name: `svg ${id.slice(0, 2)}` }, at),
    ]);
  };

  const handlePaste = (event: ClipboardEvent) => {
    const { clipboardData } = event;
    if (isIgnoredTarget(event.target) || clipboardData === null) return;
    const files = [...clipboardData.files];
    if (files.length > 0) {
      event.preventDefault();
      options.uploadImages?.(files, viewCenter());
      return;
    }
    const text = clipboardData.getData("text").trim();
    if (text === "") return;
    if (isClipboardToken(text)) {
      event.preventDefault();
      controller.paste(text);
      return;
    }
    if (core.getSnapshot().selectedIds.length > 0) return;
    event.preventDefault();
    insertText(text, viewCenter());
  };

  document.addEventListener("keydown", handleKeyDown);
  document.addEventListener("keyup", handleKeyUp);
  if (!options.isReadOnly) {
    document.addEventListener("copy", handleCopy);
    document.addEventListener("cut", handleCut);
    document.addEventListener("paste", handlePaste);
  }

  return () => {
    document.removeEventListener("keydown", handleKeyDown);
    document.removeEventListener("keyup", handleKeyUp);
    document.removeEventListener("copy", handleCopy);
    document.removeEventListener("cut", handleCut);
    document.removeEventListener("paste", handlePaste);
  };
}
