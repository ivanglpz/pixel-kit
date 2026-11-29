import { useEffect, useState } from "react";
import { useCore } from "../bridge/CoreContext";
import { shouldSaveThumbnail } from "../bridge/pure-core";
import { useRouteProjectId } from "./useRouteProjectId";
import { useSaveThumbnail } from "./useSaveThumbnail";
import { createIdleDebounce } from "./idle-debounce";

const THUMBNAIL_DELAY_MS = 3_000;

export function useThumbnailSync() {
  const core = useCore();
  const projectId = useRouteProjectId();

  const [thumbnailVersion, setThumbnailVersion] = useState<number | null>(null);

  const { mutate } = useSaveThumbnail();

  useEffect(() => {
    if (projectId === null) return;
    const debounce = createIdleDebounce(() => {
      const { doc } = core.getSnapshot();
      if (!shouldSaveThumbnail(doc, thumbnailVersion)) return;
      setThumbnailVersion(doc.version);
      mutate({ projectId, core });
    }, THUMBNAIL_DELAY_MS);
    const unsubscribe = core.subscribe("doc", debounce.schedule);
    debounce.schedule();
    return () => {
      unsubscribe();
      debounce.cancel();
    };
  }, [core, projectId, thumbnailVersion, mutate]);
}
