import type { ReactNode } from "react";

type LegalSectionProps = {
  readonly title: string;
  readonly children: ReactNode;
};

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="flex flex-col gap-3 text-base leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}
