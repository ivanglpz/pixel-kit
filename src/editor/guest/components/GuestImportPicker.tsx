import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLastOrganization } from "@/hooks/useLastOrganization";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import type { GuestImportSelection } from "@/utils/guestImport";
import { buildProjectsHref } from "@/utils/organizationRoutes";
import type { GuestRecord } from "@/editor/guest/utils/guest-record";

const CHECKBOX_CLASS =
  "size-4 shrink-0 cursor-pointer rounded-sm border border-edge accent-brand focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:outline-none";

interface GuestImportPickerProps {
  readonly records: readonly GuestRecord[];
  readonly isPending: boolean;
  readonly onImport: (selection: GuestImportSelection) => void;
}

function toggleId(ids: readonly string[], id: string): readonly string[] {
  return ids.includes(id)
    ? ids.filter((current) => current !== id)
    : [...ids, id];
}

export function GuestImportPicker({
  records,
  isPending,
  onImport,
}: GuestImportPickerProps) {
  const t = useTranslations("editor.guest.import");
  const lastOrganizationId = useLastOrganization();
  const { formatEditedAt } = usePastDateFormat();
  const [now] = useState(() => new Date());
  const [selectedIds, setSelectedIds] = useState<readonly string[]>(() =>
    records.map((record) => record.importId),
  );

  const selectedCount = selectedIds.length;
  const isAllSelected = selectedCount === records.length;

  const handleToggleAll = () =>
    setSelectedIds(
      isAllSelected ? [] : records.map((record) => record.importId),
    );

  const handleImport = () =>
    onImport(
      isAllSelected
        ? { kind: "all" }
        : { kind: "some", importIds: selectedIds },
    );

  return (
    <div className="flex h-full w-full items-center justify-center bg-bg px-4 text-text">
      <section
        aria-labelledby="guest-import-title"
        className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-edge bg-panel p-5"
      >
        <header className="flex flex-col gap-1">
          <h1 id="guest-import-title" className="text-base font-semibold">
            {t("pickTitle")}
          </h1>
          <p className="text-xs text-subtle">{t("pickDescription")}</p>
        </header>
        <label className="flex items-center gap-2 border-b border-edge pb-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={isAllSelected}
            onChange={handleToggleAll}
            className={CHECKBOX_CLASS}
          />
          {t("selectAll", { count: records.length })}
        </label>
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {records.map((record) => {
            const edited = formatEditedAt(
              new Date(record.updatedAt).toISOString(),
              now,
            );
            return (
              <li key={record.importId}>
                <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 hover:bg-field-hover">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(record.importId)}
                    onChange={() =>
                      setSelectedIds((ids) => toggleId(ids, record.importId))
                    }
                    className={CHECKBOX_CLASS}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span title={record.name} className="truncate text-xs">
                      {record.name}
                    </span>
                    <span
                      title={edited.title}
                      className="truncate text-2xs text-subtle tabular-nums"
                    >
                      {edited.label}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <footer className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href={buildProjectsHref(lastOrganizationId)}>
              {t("notNow")}
            </Link>
          </Button>
          <Button
            size="sm"
            disabled={selectedCount === 0 || isPending}
            className="bg-brand text-xs text-on-brand hover:bg-brand/90"
            onClick={handleImport}
          >
            {t("move", { count: selectedCount })}
          </Button>
        </footer>
      </section>
    </div>
  );
}
