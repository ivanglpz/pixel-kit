import { useEffect, useState } from "react";
import { useCore } from "@/editor/bridge/CoreContext";
import { shouldSaveThumbnail } from "@/editor/bridge/pure-core";
import { useRouteProjectId } from "./useRouteProjectId";
import { useSaveThumbnail } from "./useSaveThumbnail";
import { createIdleDebounce } from "./idle-debounce";

const THUMBNAIL_DELAY_MS = 1_000;
const MAX_THUMBNAIL_FAILURES = 3;

export function useThumbnailSync() {
  const core = useCore();
  const projectId = useRouteProjectId();

  const [thumbnailVersion, setThumbnailVersion] = useState<number | null>(null);
  const [failures, setFailures] = useState(0);

  const { mutate } = useSaveThumbnail();

  useEffect(() => {
    if (projectId === null || failures >= MAX_THUMBNAIL_FAILURES) return;
    const debounce = createIdleDebounce(() => {
      const { doc } = core.getSnapshot();
      if (!shouldSaveThumbnail(doc, thumbnailVersion)) return;
      setThumbnailVersion(doc.version);
      mutate(
        { projectId, core },
        {
          onError: () => {
            setFailures((count) => count + 1);
            setThumbnailVersion(null);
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
  }, [core, projectId, thumbnailVersion, failures, mutate]);
}
