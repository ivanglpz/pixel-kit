import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLastOrganization } from "@/features/organizations";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import type { GuestImportSelection } from "@/domain/guest-import";
import { buildProjectsHref } from "@/config/routes";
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

function useImportSelection(records: readonly GuestRecord[]) {
  const [selectedIds, setSelectedIds] = useState<readonly string[]>(() =>
    records.map((record) => record.importId),
  );

  const isAllSelected = selectedIds.length === records.length;

  const toggleAll = () =>
    setSelectedIds(
      isAllSelected ? [] : records.map((record) => record.importId),
    );

  const toggle = (importId: string) =>
    setSelectedIds((ids) => toggleId(ids, importId));

  return { selectedIds, isAllSelected, toggleAll, toggle };
}

function PickerHeader() {
  const t = useTranslations("editor.guest.import");

  return (
    <header className="flex flex-col gap-1">
      <h1 id="guest-import-title" className="text-base font-semibold">
        {t("pickTitle")}
      </h1>
      <p className="text-xs text-subtle">{t("pickDescription")}</p>
    </header>
  );
}

interface SelectAllRowProps {
  readonly count: number;
  readonly isChecked: boolean;
  readonly onChange: () => void;
}

function SelectAllRow({ count, isChecked, onChange }: SelectAllRowProps) {
  const t = useTranslations("editor.guest.import");

  return (
    <label className="flex items-center gap-2 border-b border-edge pb-2 text-xs font-medium">
      <input
        type="checkbox"
        checked={isChecked}
        onChange={onChange}
        className={CHECKBOX_CLASS}
      />
      {t("selectAll", { count })}
    </label>
  );
}

interface ImportRowProps {
  readonly record: GuestRecord;
  readonly now: Date;
  readonly isChecked: boolean;
  readonly onToggle: (importId: string) => void;
}

function ImportRow({ record, now, isChecked, onToggle }: ImportRowProps) {
  const { formatEditedAt } = usePastDateFormat();

  const edited = formatEditedAt(new Date(record.updatedAt).toISOString(), now);

  return (
    <li>
      <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 hover:bg-field-hover">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => onToggle(record.importId)}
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
}

interface ImportListProps {
  readonly records: readonly GuestRecord[];
  readonly selectedIds: readonly string[];
  readonly onToggle: (importId: string) => void;
}

function ImportList({ records, selectedIds, onToggle }: ImportListProps) {
  const [now] = useState(() => new Date());

  return (
    <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
      {records.map((record) => (
        <ImportRow
          key={record.importId}
          record={record}
          now={now}
          isChecked={selectedIds.includes(record.importId)}
          onToggle={onToggle}
        />
      ))}
    </ul>
  );
}

interface ImportFooterProps {
  readonly selectedIds: readonly string[];
  readonly isAllSelected: boolean;
  readonly isPending: boolean;
  readonly onImport: (selection: GuestImportSelection) => void;
}

function ImportFooter({
  selectedIds,
  isAllSelected,
  isPending,
  onImport,
}: ImportFooterProps) {
  const t = useTranslations("editor.guest.import");
  const lastOrganizationId = useLastOrganization();

  const selectedCount = selectedIds.length;

  const handleImport = () =>
    onImport(
      isAllSelected
        ? { kind: "all" }
        : { kind: "some", importIds: selectedIds },
    );

  return (
    <footer className="flex items-center justify-end gap-2">
      <Button variant="ghost" size="sm" asChild>
        <Link href={buildProjectsHref(lastOrganizationId)}>{t("notNow")}</Link>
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
  );
}

export function GuestImportPicker({
  records,
  isPending,
  onImport,
}: GuestImportPickerProps) {
  const { selectedIds, isAllSelected, toggleAll, toggle } =
    useImportSelection(records);

  return (
    <div className="flex h-full w-full items-center justify-center bg-bg px-4 text-text">
      <section
        aria-labelledby="guest-import-title"
        className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-edge bg-panel p-5"
      >
        <PickerHeader />
        <SelectAllRow
          count={records.length}
          isChecked={isAllSelected}
          onChange={toggleAll}
        />
        <ImportList
          records={records}
          selectedIds={selectedIds}
          onToggle={toggle}
        />
        <ImportFooter
          selectedIds={selectedIds}
          isAllSelected={isAllSelected}
          isPending={isPending}
          onImport={onImport}
        />
      </section>
    </div>
  );
}
