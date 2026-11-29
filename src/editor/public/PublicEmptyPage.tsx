import { selectRootIds } from "../bridge/selectors";
import { useCoreSelector } from "../bridge/useCoreSelector";
import { useTranslations } from "next-intl";

export function PublicEmptyPage() {
  const t = useTranslations("editor.public");
  const rootIds = useCoreSelector("doc", selectRootIds);

  if (rootIds.length > 0) return null;

  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-subtle"
    >
      {t("emptyPage")}
    </div>
  );
}
