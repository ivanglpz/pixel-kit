import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

const SKELETON_ROWS = ["a", "b", "c", "d", "e", "f"] as const;

export function VariablesLoading() {
  const t = useTranslations("editor.variables");
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="flex flex-col gap-1 px-3 py-2"
    >
      {SKELETON_ROWS.map((row) => (
        <div
          key={row}
          className="h-7 animate-pulse rounded-md bg-field motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function VariablesLoadError({
  onRetry,
}: {
  readonly onRetry: () => void;
}) {
  const t = useTranslations("editor.variables");
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <p className="text-xs text-text">{t("loadError")}</p>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
        {t("tryAgain")}
      </Button>
    </div>
  );
}

interface VariablesEmptyProps {
  readonly organizationName: string | null;
  readonly canCreate: boolean;
  readonly onCreate: () => void;
}

export function VariablesEmpty({
  organizationName,
  canCreate,
  onCreate,
}: VariablesEmptyProps) {
  const t = useTranslations("editor.variables");
  const description =
    organizationName === null
      ? t("emptyDescription")
      : t("emptyDescriptionNamed", { name: organizationName });

  return (
    <div
      role="status"
      className="flex flex-col items-center gap-1 px-4 py-8 text-center"
    >
      <Palette aria-hidden="true" size={20} className="text-faint" />
      <p className="text-xs font-medium text-text">{t("emptyTitle")}</p>
      {canCreate ? (
        <>
          <p className="text-2xs text-subtle">{description}</p>
          <Button
            type="button"
            size="sm"
            className="mt-2 bg-brand text-xs text-on-brand hover:bg-brand/90"
            onClick={onCreate}
          >
            {t("create")}
          </Button>
        </>
      ) : (
        <p className="text-2xs text-subtle">{t("emptyReadOnly")}</p>
      )}
    </div>
  );
}

interface VariablesNoResultsProps {
  readonly query: string;
  readonly onClear: () => void;
}

export function VariablesNoResults({
  query,
  onClear,
}: VariablesNoResultsProps) {
  const t = useTranslations("editor.variables");
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 px-4 py-8 text-center"
    >
      <p className="text-xs break-words text-subtle">
        {t("noMatch", { query: query.trim() })}
      </p>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        {t("clearSearch")}
      </Button>
    </div>
  );
}
