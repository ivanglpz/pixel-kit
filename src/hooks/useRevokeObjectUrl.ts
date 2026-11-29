import { useEffect } from "react";

export function useRevokeObjectUrl(objectUrl: string | null) {
  useEffect(
    () => () => {
      if (objectUrl !== null) URL.revokeObjectURL(objectUrl);
    },
    [objectUrl],
  );
}
