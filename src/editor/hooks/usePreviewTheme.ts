import { useTheme } from "next-themes";
import type { PreviewTheme } from "../icon-catalogs/types";

export function usePreviewTheme(): PreviewTheme {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === "dark" ? "dark" : "light";
}
