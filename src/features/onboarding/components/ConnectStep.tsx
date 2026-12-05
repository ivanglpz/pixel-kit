import type { ReactNode } from "react";

export function ConnectStep({
  number,
  title,
  children,
}: {
  readonly number: number;
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-xs font-medium">
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center rounded-full bg-field text-2xs font-medium tabular-nums"
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
