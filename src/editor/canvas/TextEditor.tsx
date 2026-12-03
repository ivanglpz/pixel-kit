import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { useCore } from "../bridge/CoreContext";
import { selectCurrentPage, selectEditingTextId } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useNode } from "../bridge/useNode";
import type { StoredNode } from "../core/document";
import type { VerticalAlign } from "../core/types";
import { commitTextEdit, resolveScreenMatrix } from "../bridge/pure-core";
import {
  cssFontWeight,
  documentFontFace,
  fontFamilyStack,
} from "../constants/fonts";
import { useDocumentFont } from "@/editor/pickers/font/useDocumentFont";
import { useTranslations } from "next-intl";

const PAGE_TOPICS = ["doc", "viewport"] as const;
const LINE_HEIGHT = 1.45;
const VERTICAL_ALIGN_CLASSES: Readonly<Record<VerticalAlign, string>> = {
  top: "items-start",
  middle: "items-center",
  bottom: "items-end",
};

interface TextEditorFieldProps {
  readonly nodeId: string;
}

interface TextEditorTextareaProps {
  readonly node: StoredNode;
  readonly text: string;
  readonly onChange: (text: string) => void;
  readonly onBlur: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

function frameStyle(
  node: StoredNode,
  matrix: readonly number[],
): CSSProperties {
  return {
    transform: `matrix(${matrix.join(",")})`,
    width: node.props.width,
    height: node.props.height,
  };
}

function textareaStyle(node: StoredNode): CSSProperties {
  return {
    color: node.props.fillColor,
    caretColor: node.props.fillColor,
    opacity: node.props.opacity,
    fontFamily: fontFamilyStack(node.props.fontFamily),
    fontSize: node.props.fontSize,
    fontWeight: cssFontWeight(node.props.fontFamily, node.props.fontWeight),
    lineHeight: LINE_HEIGHT,
    textAlign: node.props.align,
  };
}

function TextEditorTextarea({
  node,
  text,
  onChange,
  onBlur,
  onKeyDown,
}: TextEditorTextareaProps) {
  const t = useTranslations("editor.canvas");

  return (
    <textarea
      autoFocus
      aria-label={t("editText")}
      className="m-0 max-h-full w-full resize-none overflow-hidden whitespace-pre-wrap break-words border-0 bg-transparent p-0 outline-none field-sizing-content"
      style={textareaStyle(node)}
      value={text}
      onChange={(event) => onChange(event.target.value)}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    />
  );
}

function TextEditorField({ nodeId }: TextEditorFieldProps) {
  const core = useCore();

  const node = useNode(nodeId);
  const page = useCoreSelector(PAGE_TOPICS, selectCurrentPage);

  const [text, setText] = useState(node === null ? "" : node.props.text);

  const matrix = page === null ? null : resolveScreenMatrix(page, nodeId);

  const handleBlur = () => commitTextEdit(core, nodeId, text);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    commitTextEdit(core, nodeId, text);
  };

  useDocumentFont(
    node === null
      ? null
      : documentFontFace(node.props.fontFamily, node.props.fontWeight),
  );

  if (node === null || matrix === null) return null;

  return (
    <div
      className={cn(
        "absolute left-0 top-0 flex origin-top-left",
        VERTICAL_ALIGN_CLASSES[node.props.verticalAlign],
      )}
      style={frameStyle(node, matrix)}
    >
      <TextEditorTextarea
        node={node}
        text={text}
        onChange={setText}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}

export function TextEditor() {
  const nodeId = useCoreSelector("interaction", selectEditingTextId);

  if (nodeId === null) return null;
  return <TextEditorField key={nodeId} nodeId={nodeId} />;
}
