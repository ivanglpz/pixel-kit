import { Input } from "@/components/ui/input";
import {
  EDITOR_SHORTCUTS,
  MOD_KEY,
  type EditorShortcut,
  type ShortcutGroup,
} from "@/editor/ui";
import { Search } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";

const SHORTCUT_GROUPS: readonly ShortcutGroup[] = ["Tools", "Edit", "View"];

function detectMac(): boolean {
  return /Mac|iPhone|iPad/.test(navigator.userAgent);
}

function formatKey(key: string, isMac: boolean): string {
  if (key !== MOD_KEY) return key;
  return isMac ? "⌘" : "Ctrl";
}

function matchesQuery(
  shortcut: EditorShortcut,
  label: string,
  query: string,
  isMac: boolean,
): boolean {
  const keys = shortcut.combos.flatMap((combo) =>
    combo.map((key) => formatKey(key, isMac)),
  );
  return [label, ...keys].some((text) => text.toLowerCase().includes(query));
}

interface ShortcutRowProps {
  readonly shortcut: EditorShortcut;
  readonly isMac: boolean;
}

function ShortcutRow({ shortcut, isMac }: ShortcutRowProps) {
  const t = useTranslations("settings.shortcuts");
  return (
    <li className="flex items-center justify-between gap-3 py-2 text-xs">
      <span>{t(`actions.${shortcut.id}`)}</span>
      <span className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
        {shortcut.combos.map((combo, comboIndex) => (
          <span key={combo.join("+")} className="flex items-center gap-1">
            {comboIndex > 0 && (
              <span className="text-2xs text-faint">{t("or")}</span>
            )}
            {combo.map((key) => (
              <kbd
                key={key}
                className="rounded border border-edge bg-field px-1.5 font-sans text-2xs"
              >
                {formatKey(key, isMac)}
              </kbd>
            ))}
          </span>
        ))}
      </span>
    </li>
  );
}

interface ShortcutGroupSectionProps {
  readonly group: ShortcutGroup;
  readonly shortcuts: readonly EditorShortcut[];
  readonly isMac: boolean;
}

function ShortcutGroupSection({
  group,
  shortcuts,
  isMac,
}: ShortcutGroupSectionProps) {
  const t = useTranslations("settings.shortcuts");
  if (shortcuts.length === 0) return null;
  return (
    <section className="flex max-w-lg flex-col gap-1">
      <h3 className="pb-1 text-2xs font-medium tracking-wide text-faint uppercase">
        {t(`groups.${group}`)}
      </h3>
      <ul className="flex flex-col divide-y divide-edge">
        {shortcuts.map((shortcut) => (
          <ShortcutRow key={shortcut.id} shortcut={shortcut} isMac={isMac} />
        ))}
      </ul>
    </section>
  );
}

function ShortcutsHeader() {
  const t = useTranslations("settings.shortcuts");
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      <p className="text-xs text-subtle">{t("description")}</p>
    </div>
  );
}

interface ShortcutsSearchProps {
  readonly query: string;
  readonly onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function ShortcutsSearch({ query, onChange }: ShortcutsSearchProps) {
  const t = useTranslations("settings.shortcuts");
  return (
    <div className="relative max-w-sm">
      <Search
        aria-hidden="true"
        className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-faint"
      />
      <Input
        type="search"
        aria-label={t("search")}
        placeholder={t("search")}
        value={query}
        onChange={onChange}
        className="pl-8"
      />
    </div>
  );
}

export function ShortcutsSettings() {
  const t = useTranslations("settings.shortcuts");
  const [query, setQuery] = useState("");
  const [isMac] = useState(detectMac);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleShortcuts = EDITOR_SHORTCUTS.filter((shortcut) =>
    matchesQuery(shortcut, t(`actions.${shortcut.id}`), normalizedQuery, isMac),
  );

  const handleQueryChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    setQuery(event.target.value);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <ShortcutsHeader />
      <ShortcutsSearch query={query} onChange={handleQueryChange} />
      {visibleShortcuts.length === 0 && (
        <p className="text-xs text-subtle">
          {t("noMatch", { query: query.trim() })}
        </p>
      )}
      {SHORTCUT_GROUPS.map((group) => (
        <ShortcutGroupSection
          key={group}
          group={group}
          shortcuts={visibleShortcuts.filter(
            (shortcut) => shortcut.group === group,
          )}
          isMac={isMac}
        />
      ))}
    </div>
  );
}
