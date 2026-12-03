import { useId, type ReactNode } from "react";

interface PropertySectionProps {
  readonly title: string;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
}

export function PropertySection({
  title,
  actions,
  children,
}: PropertySectionProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-2 border-b border-edge px-3 py-3 last:border-b-0"
    >
      <header className="flex h-6 items-center justify-between">
        <h3 id={titleId} className="text-2xs font-medium text-subtle">
          {title}
        </h3>
        {actions === undefined ? null : (
          <div className="flex items-center gap-1">{actions}</div>
        )}
      </header>
      {children}
    </section>
  );
}
