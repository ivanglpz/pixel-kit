import { useEffect, useState } from "react";
import { useCore } from "../bridge/CoreContext";
import { useRouteProjectId } from "./useRouteProjectId";
import { useSaveThumbnail } from "./useSaveThumbnail";
import { createIdleDebounce } from "./idle-debounce";

const THUMBNAIL_DELAY_MS = 20_000;

export function useThumbnailSync() {
  const core = useCore();
  const projectId = useRouteProjectId();

  const [thumbnailVersion, setThumbnailVersion] = useState(
    () => core.getSnapshot().doc.version,
  );

  const saveThumbnail = useSaveThumbnail();

  const { mutate } = saveThumbnail;

  useEffect(() => {
    if (projectId === null) return;
    const debounce = createIdleDebounce(() => {
      const { doc } = core.getSnapshot();
      if (
        doc.version === doc.savedVersion &&
        doc.version !== thumbnailVersion
      ) {
        mutate(
          { projectId, core },
          { onSuccess: () => setThumbnailVersion(doc.version) },
        );
      }
    }, THUMBNAIL_DELAY_MS);
    const unsubscribe = core.subscribe("doc", debounce.schedule);
    debounce.schedule();
    return () => {
      unsubscribe();
      debounce.cancel();
    };
  }, [core, projectId, thumbnailVersion, mutate]);
}
