import type { ReactNode } from "react";

export function renderTruncatedName(chunks: ReactNode) {
  return (
    <span className="inline-block max-w-64 truncate align-bottom">
      {chunks}
    </span>
  );
}
