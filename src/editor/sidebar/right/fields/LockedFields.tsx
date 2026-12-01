import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

interface LockedFieldsProps {
  readonly locked: boolean;
  readonly children: ReactNode;
}

export function LockedFields({ locked, children }: LockedFieldsProps) {
  const t = useTranslations("editor.components.instance");

  if (!locked) return children;

  return (
    <div title={t("editInComponent")}>
      <fieldset disabled className="m-0 min-w-0 border-0 p-0 opacity-60">
        {children}
      </fieldset>
    </div>
  );
}
