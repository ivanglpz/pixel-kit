import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { useCore } from "../bridge/CoreContext";
import { selectCurrentPage, selectEditingTextId } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useNode } from "../bridge/useNode";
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

type EditingNode = NonNullable<ReturnType<typeof useNode>>;
type ScreenMatrix = NonNullable<ReturnType<typeof resolveScreenMatrix>>;

interface TextEditorBoxProps {
  readonly node: EditingNode;
  readonly matrix: ScreenMatrix;
  readonly children: ReactNode;
}

function textareaStyle(props: EditingNode["props"]): CSSProperties {
  return {
    color: props.fillColor,
    caretColor: props.fillColor,
    opacity: props.opacity,
    fontFamily: fontFamilyStack(props.fontFamily),
    fontSize: props.fontSize,
    fontWeight: cssFontWeight(props.fontFamily, props.fontWeight),
    lineHeight: LINE_HEIGHT,
    textAlign: props.align,
  };
}

function TextEditorBox({ node, matrix, children }: TextEditorBoxProps) {
  return (
    <div
      className={cn(
        "absolute left-0 top-0 flex origin-top-left",
        VERTICAL_ALIGN_CLASSES[node.props.verticalAlign],
      )}
      style={{
        transform: `matrix(${matrix.join(",")})`,
        width: node.props.width,
        height: node.props.height,
      }}
    >
      {children}
    </div>
  );
}

function TextEditorField({ nodeId }: TextEditorFieldProps) {
  const t = useTranslations("editor.canvas");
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
    <TextEditorBox node={node} matrix={matrix}>
      <textarea
        autoFocus
        aria-label={t("editText")}
        className="m-0 max-h-full w-full resize-none overflow-hidden whitespace-pre-wrap break-words border-0 bg-transparent p-0 outline-none field-sizing-content"
        style={textareaStyle(node.props)}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    </TextEditorBox>
  );
}

export function TextEditor() {
  const nodeId = useCoreSelector("interaction", selectEditingTextId);

  if (nodeId === null) return null;
  return <TextEditorField key={nodeId} nodeId={nodeId} />;
}
