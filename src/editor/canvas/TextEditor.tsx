import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { useCore } from "../bridge/CoreContext";
import { selectCurrentPage, selectEditingTextId } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useNode } from "../bridge/useNode";
import type { VerticalAlign } from "../core/types";
import {
  commitTextEdit,
  resolveScreenMatrix,
} from "../core/interaction/text-edit";

const PAGE_TOPICS = ["doc", "viewport"] as const;
const LINE_HEIGHT = 1.45;
const FALLBACK_FAMILY = "sans-serif";
const VERTICAL_ALIGN_CLASSES: Readonly<Record<VerticalAlign, string>> = {
  top: "items-start",
  middle: "items-center",
  bottom: "items-end",
};

interface TextEditorFieldProps {
  nodeId: string;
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

  if (node === null || matrix === null) return null;

  const { props } = node;

  return (
    <div
      className={cn(
        "absolute left-0 top-0 flex origin-top-left",
        VERTICAL_ALIGN_CLASSES[props.verticalAlign],
      )}
      style={{
        transform: `matrix(${matrix.join(",")})`,
        width: props.width,
        height: props.height,
      }}
    >
      <textarea
        autoFocus
        aria-label="Edit text"
        className="m-0 max-h-full w-full resize-none overflow-hidden whitespace-pre-wrap break-words border-0 bg-transparent p-0 outline-none field-sizing-content"
        style={{
          color: props.fillColor,
          caretColor: props.fillColor,
          opacity: props.opacity,
          fontFamily: `${props.fontFamily}, ${FALLBACK_FAMILY}`,
          fontSize: props.fontSize,
          fontWeight: props.fontWeight,
          lineHeight: LINE_HEIGHT,
          textAlign: props.align,
        }}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onFocus={(event) => event.currentTarget.select()}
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
