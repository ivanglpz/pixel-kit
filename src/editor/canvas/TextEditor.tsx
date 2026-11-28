import { useState, type KeyboardEvent } from "react";
import { useCore } from "../bridge/CoreContext";
import { selectCurrentPage, selectEditingTextId } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useNode } from "../bridge/useNode";
import {
  commitTextEdit,
  resolveScreenMatrix,
} from "../core/interaction/text-edit";

const PAGE_TOPICS = ["doc", "viewport"] as const;
const LINE_HEIGHT = 1.45;

interface TextEditorFieldProps {
  nodeId: string;
}

function TextEditorField({ nodeId }: TextEditorFieldProps) {
  const core = useCore();

  const node = useNode(nodeId);
  const page = useCoreSelector(PAGE_TOPICS, selectCurrentPage);

  const [text, setText] = useState(node === null ? "" : node.props.text);

  if (node === null || page === null) return null;

  const { props } = node;
  const matrix = resolveScreenMatrix(page, nodeId);

  const handleBlur = () => commitTextEdit(core, nodeId, text);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    commitTextEdit(core, nodeId, text);
  };

  return (
    <textarea
      autoFocus
      aria-label="Edit text"
      className="absolute left-0 top-0 m-0 origin-top-left resize-none overflow-hidden whitespace-pre-wrap border-0 bg-transparent p-0 outline-none"
      style={{
        transform: `matrix(${matrix.join(",")})`,
        width: props.width,
        height: props.height,
        color: props.fillColor,
        caretColor: props.fillColor,
        opacity: props.opacity,
        fontFamily: props.fontFamily,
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
  );
}

export function TextEditor() {
  const nodeId = useCoreSelector("interaction", selectEditingTextId);

  if (nodeId === null) return null;
  return <TextEditorField key={nodeId} nodeId={nodeId} />;
}
