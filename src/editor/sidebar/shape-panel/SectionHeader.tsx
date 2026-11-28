import type { ReactNode } from "react";
import { commonStyles } from "./styles";

interface SectionHeaderProps {
  title: string;
  children?: ReactNode;
}

export function SectionHeader({ title, children }: SectionHeaderProps) {
  return (
    <div className={commonStyles.sectionHeader}>
      <p className={commonStyles.sectionTitle}>{title}</p>
      <div className="flex flex-row gap-1.5">{children}</div>
    </div>
  );
}
