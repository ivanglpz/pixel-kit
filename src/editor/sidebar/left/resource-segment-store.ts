import { createLocalStorageCell } from "@/lib/local-storage-cell";

const RESOURCE_SEGMENT_STORAGE_KEY = "editor_resource_segment";

export const RESOURCE_SEGMENTS = ["images", "components"] as const;

export type ResourceSegment = (typeof RESOURCE_SEGMENTS)[number];

const DEFAULT_SEGMENT: ResourceSegment = "images";

function isResourceSegment(value: string | null): value is ResourceSegment {
  return RESOURCE_SEGMENTS.some((segment) => segment === value);
}

function parseSegment(raw: string | null): ResourceSegment {
  return isResourceSegment(raw) ? raw : DEFAULT_SEGMENT;
}

const cell = createLocalStorageCell({
  key: RESOURCE_SEGMENT_STORAGE_KEY,
  parse: parseSegment,
  serverSnapshot: DEFAULT_SEGMENT,
  saveError: { kind: "silent" },
});

function setSegment(segment: ResourceSegment): boolean {
  return cell.write(segment);
}

export const resourceSegmentStore = {
  subscribe: cell.subscribe,
  getSnapshot: cell.getSnapshot,
  getServerSnapshot: cell.getServerSnapshot,
  setSegment,
};
