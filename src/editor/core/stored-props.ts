import { isRecord, parseNodeProps, type JsonRecord } from "./schema";
import type { NodeProps } from "./types";

export const STORED_PROPS_VERSION = 1;

export const STORED_NODE_DEFAULTS_V1: NodeProps = Object.freeze({
  label: "Default Text",
  isComponent: false,
  sourceShapeId: null,
  x: 0,
  y: 0,
  copyX: 0,
  copyY: 0,
  offsetX: 0,
  offsetY: 0,
  offsetCopyX: 0,
  offsetCopyY: 0,
  rotation: 0,
  width: 100,
  height: 100,
  points: Object.freeze([]),
  image: Object.freeze({
    src: "/placeholder.svg",
    width: 1200,
    height: 1200,
    name: "default.png",
  }),
  visible: true,
  isLocked: false,
  opacity: 1,
  fillColor: "#ffffff",
  strokeColor: "#ffffff",
  strokeWidth: 0,
  lineCap: "round",
  lineJoin: "round",
  dash: 0,
  shadowColor: "#ffffff",
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  shadowOpacity: 0,
  text: "Hello World",
  fontFamily: "Roboto",
  fontSize: 24,
  fontStyle: "Roboto",
  fontWeight: "normal",
  textDecoration: "none",
  align: "left",
  verticalAlign: "top",
  isLayout: false,
  flexDirection: "row",
  justifyContent: "flex-start",
  alignItems: "flex-start",
  flexWrap: "nowrap",
  gap: 0,
  fillContainerWidth: false,
  fillContainerHeight: false,
  borderRadius: 0,
  isAllBorderRadius: false,
  borderTopLeftRadius: 0,
  borderTopRightRadius: 0,
  borderBottomRightRadius: 0,
  borderBottomLeftRadius: 0,
  minWidth: 0,
  minHeight: 0,
  maxWidth: 0,
  maxHeight: 0,
  isAllPadding: false,
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  padding: 0,
  bindings: Object.freeze([]),
  component: null,
  instance: null,
});

const STORED_DEFAULT_ENTRIES: JsonRecord = Object.fromEntries(
  Object.entries(STORED_NODE_DEFAULTS_V1),
);

export type CompactNodeProps = Readonly<
  Partial<Record<keyof NodeProps, unknown>>
>;

function isSameStoredValue(first: unknown, second: unknown): boolean {
  if (first === second) return true;
  if (Array.isArray(first) && Array.isArray(second)) {
    return (
      first.length === second.length &&
      first.every((item, index) => isSameStoredValue(item, second[index]))
    );
  }
  if (isRecord(first) && isRecord(second)) {
    const keys = Object.keys(first);
    return (
      keys.length === Object.keys(second).length &&
      keys.every(
        (key) =>
          Object.hasOwn(second, key) &&
          isSameStoredValue(first[key], second[key]),
      )
    );
  }
  return false;
}

function isStoredDefault(key: string, value: unknown): boolean {
  return (
    Object.hasOwn(STORED_DEFAULT_ENTRIES, key) &&
    isSameStoredValue(value, STORED_DEFAULT_ENTRIES[key])
  );
}

export function compactNodeProps(props: NodeProps): CompactNodeProps {
  return Object.fromEntries(
    Object.entries(props).filter(
      ([key, value]) => !isStoredDefault(key, value),
    ),
  );
}

export function expandNodeProps(compact: JsonRecord): NodeProps {
  return parseNodeProps({ ...STORED_NODE_DEFAULTS_V1, ...compact });
}
