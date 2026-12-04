import { useEffect, useState } from "react";
import { useCore } from "@/editor/bridge/CoreContext";
import {
  resolveCoverKey,
  shouldSaveThumbnail,
  type ThumbnailMark,
} from "@/editor/bridge/pure-core";
import type { DocumentState, PageState } from "@/editor/core/document";
import { useProject } from "./useProject";
import { useRouteProjectId } from "./useRouteProjectId";
import { useSaveThumbnail } from "./useSaveThumbnail";
import { createIdleDebounce } from "./idle-debounce";

const THUMBNAIL_DELAY_MS = 1_000;
const MAX_THUMBNAIL_FAILURES = 3;

export function thumbnailMarkFor(
  doc: Pick<DocumentState, "version"> & {
    readonly pages: readonly Pick<PageState, "id">[];
  },
  coverPageId: string | null,
): ThumbnailMark {
  return {
    version: doc.version,
    coverKey: resolveCoverKey(doc, coverPageId),
  };
}

export function useThumbnailSync() {
  const core = useCore();
  const projectId = useRouteProjectId();

  const project = useProject(projectId);
  const [thumbnailMark, setThumbnailMark] = useState<ThumbnailMark | null>(
    null,
  );
  const [failures, setFailures] = useState(0);

  const { mutate } = useSaveThumbnail();

  const coverPageId = project.data?.summary.coverPageId ?? null;

  useEffect(() => {
    if (projectId === null || failures >= MAX_THUMBNAIL_FAILURES) return;
    const debounce = createIdleDebounce(() => {
      const { doc } = core.getSnapshot();
      if (!shouldSaveThumbnail(doc, thumbnailMark, coverPageId)) return;
      setThumbnailMark(thumbnailMarkFor(doc, coverPageId));
      mutate(
        { projectId, core },
        {
          onError: () => {
            setFailures((count) => count + 1);
            setThumbnailMark(null);
          },
        },
      );
    }, THUMBNAIL_DELAY_MS);
    const unsubscribe = core.subscribe("doc", debounce.schedule);
    debounce.schedule();
    return () => {
      unsubscribe();
      debounce.cancel();
    };
  }, [core, projectId, thumbnailMark, coverPageId, failures, mutate]);
}
