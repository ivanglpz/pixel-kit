import type { EditorSnapshot } from "../core/session";
import type { NodeKind, NodeProps } from "../core/types";
import { splitKindsKey } from "../utils/inspector";
import {
  FONT_FAMILIES_KEY_SEPARATOR,
  selectCanRotateSelected,
  selectSelectedCount,
  selectSelectedFontFamiliesKey,
  selectSelectedImageField,
  selectSelectedKind,
  selectSelectedKindsKey,
  selectSelectedLiveHeight,
  selectSelectedLiveRotation,
  selectSelectedLiveWidth,
  selectSelectedLiveX,
  selectSelectedLiveY,
  selectSelectedValue,
  selectSelectionTitle,
  type ImageTextKey,
  type LiveBoundsKey,
  type MaybeMixed,
  type PrimitivePropKey,
} from "./selectors";
import { useCoreSelector } from "./useCoreSelector";

const SELECTED_NODE_TOPICS = ["doc", "selection"] as const;
const LIVE_BOUNDS_TOPICS = ["doc", "selection", "interaction"] as const;
const LIVE_BOUND_SELECTORS: Readonly<
  Record<LiveBoundsKey, (snapshot: EditorSnapshot) => MaybeMixed<number>>
> = {
  x: selectSelectedLiveX,
  y: selectSelectedLiveY,
  width: selectSelectedLiveWidth,
  height: selectSelectedLiveHeight,
  rotation: selectSelectedLiveRotation,
};

export function useSelectedValue<Key extends PrimitivePropKey>(
  key: Key,
): MaybeMixed<NodeProps[Key]> {
  return useCoreSelector(SELECTED_NODE_TOPICS, (snapshot) =>
    selectSelectedValue(snapshot, key),
  );
}

export function useSelectedKind(): NodeKind | null {
  return useCoreSelector(SELECTED_NODE_TOPICS, selectSelectedKind);
}

export function useSelectedKinds(): readonly NodeKind[] {
  const kindsKey = useCoreSelector(
    SELECTED_NODE_TOPICS,
    selectSelectedKindsKey,
  );
  return splitKindsKey(kindsKey);
}

export function useSelectedFontFamilies(): readonly string[] {
  const familiesKey = useCoreSelector(
    SELECTED_NODE_TOPICS,
    selectSelectedFontFamiliesKey,
  );
  return familiesKey === ""
    ? []
    : familiesKey.split(FONT_FAMILIES_KEY_SEPARATOR);
}

export function useSelectionTitle(): string | null {
  return useCoreSelector(SELECTED_NODE_TOPICS, selectSelectionTitle);
}

export function useSelectedCount(): number {
  return useCoreSelector("selection", selectSelectedCount);
}

export function useSelectedLiveBound(key: LiveBoundsKey): MaybeMixed<number> {
  return useCoreSelector(LIVE_BOUNDS_TOPICS, LIVE_BOUND_SELECTORS[key]);
}

export function useCanRotateSelected(): boolean {
  return useCoreSelector(SELECTED_NODE_TOPICS, selectCanRotateSelected);
}

export function useSelectedImageField(key: ImageTextKey): MaybeMixed<string> {
  return useCoreSelector(SELECTED_NODE_TOPICS, (snapshot) =>
    selectSelectedImageField(snapshot, key),
  );
}
