import type { UseThemeProps } from "next-themes";
import { useTheme } from "next-themes";
import type { JSX } from "react";

type ComponentProps = {
  children: (args: { theme: UseThemeProps }) => JSX.Element;
};

export function ThemeComponent({ children }: ComponentProps): JSX.Element {
  const theme = useTheme();

  return children({ theme });
}
