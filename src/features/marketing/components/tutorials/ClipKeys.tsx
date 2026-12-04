import { EDITOR_SHORTCUTS } from "@/editor/ui";
import {
  differsByPlatform,
  keyLabel,
  type ClipShortcut,
  type Platform,
} from "@/features/marketing/utils/docs-clips";
import { useTranslations } from "next-intl";

type Combo = readonly string[];

interface ComboKeysProps {
  readonly combos: readonly Combo[];
  readonly platform: Platform;
}

function combosOf(shortcut: ClipShortcut): readonly Combo[] {
  if (shortcut.kind === "gesture") return [shortcut.combo];
  return (
    EDITOR_SHORTCUTS.find((entry) => entry.id === shortcut.id)?.combos ?? []
  );
}

function ComboKeys({ combos, platform }: ComboKeysProps) {
  const t = useTranslations("docs.clips");

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {combos.map((combo, comboIndex) => (
        <span key={combo.join("+")} className="flex items-center gap-1">
          {comboIndex > 0 && (
            <span className="text-xs text-muted-foreground">{t("or")}</span>
          )}
          {combo.map((key) => {
            const label = keyLabel(key, platform);
            return label.kind === "key" ? (
              <kbd
                key={key}
                className="min-w-6 rounded-md border border-border bg-muted px-1.5 py-0.5 text-center font-sans text-xs text-foreground shadow-[inset_0_-1px_0] shadow-border"
              >
                {label.text}
              </kbd>
            ) : (
              <span key={key} className="text-xs font-medium text-brand">
                {t(`inputs.${label.input}`)}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

interface ShortcutRowProps {
  readonly shortcut: ClipShortcut;
}

function ShortcutRow({ shortcut }: ShortcutRowProps) {
  const t = useTranslations("docs.clips");
  const tShortcuts = useTranslations("settings.shortcuts");

  const combos = combosOf(shortcut);
  const label =
    shortcut.kind === "editor"
      ? tShortcuts(`actions.${shortcut.id}`)
      : t(`gestures.${shortcut.id}`);

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-1.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex flex-col items-end gap-1">
        {differsByPlatform(combos) ? (
          (["mac", "windows"] as const).map((platform) => (
            <span key={platform} className="flex items-center gap-2">
              <span className="text-2xs text-muted-foreground">
                {t(`platforms.${platform}`)}
              </span>
              <ComboKeys combos={combos} platform={platform} />
            </span>
          ))
        ) : (
          <ComboKeys combos={combos} platform="mac" />
        )}
      </dd>
    </div>
  );
}

interface ClipKeysProps {
  readonly shortcuts: readonly ClipShortcut[];
}

export function ClipKeys({ shortcuts }: ClipKeysProps) {
  return (
    <dl className="flex flex-col divide-y divide-border border-t border-border">
      {shortcuts.map((shortcut) => (
        <ShortcutRow
          key={`${shortcut.kind}-${shortcut.id}`}
          shortcut={shortcut}
        />
      ))}
    </dl>
  );
}
