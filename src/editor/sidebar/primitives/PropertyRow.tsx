import type { ReactNode } from "react";

interface PropertyRowProps {
  readonly children: ReactNode;
}

export function PropertyRow({ children }: PropertyRowProps) {
  return <div className="grid grid-cols-2 gap-2">{children}</div>;
}
