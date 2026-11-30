import type { OAuthProvider } from "@/domain/oauth";
import { useState } from "react";
import { useBfcacheRestore } from "@/hooks/useBfcacheRestore";

export function usePressedProvider() {
  const [pressed, setPressed] = useState<OAuthProvider | null>(null);

  useBfcacheRestore(() => setPressed(null));

  return [pressed, setPressed] as const;
}
