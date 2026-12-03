import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";

const THEME_OPTIONS = ["system", "light", "dark"] as const;

const ARROW_STEPS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

const LIGHT_PREVIEW = "bg-neutral-200 [&>span]:bg-white [&>i]:bg-neutral-100";
const DARK_PREVIEW =
  "bg-neutral-900 [&>span]:bg-neutral-800 [&>i]:bg-neutral-700";

type ThemeValue = (typeof THEME_OPTIONS)[number];

const PREVIEW_BASE =
  "[&>span]:absolute [&>span]:inset-y-2 [&>span]:left-2 [&>span]:w-6 [&>span]:rounded-sm [&>i]:absolute [&>i]:inset-y-2 [&>i]:right-2 [&>i]:left-10 [&>i]:rounded-sm";

function SystemPreview() {
  return (
    <span
      aria-hidden="true"
      className="relative block h-15 w-24 overflow-hidden rounded-md border border-edge"
    >
      <span
        className={cn(
          "absolute inset-0 [clip-path:polygon(0_0,100%_0,0_100%)]",
          PREVIEW_BASE,
          LIGHT_PREVIEW,
        )}
      >
        <span />
        <i />
      </span>
      <span
        className={cn(
          "absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]",
          PREVIEW_BASE,
          DARK_PREVIEW,
        )}
      >
        <span />
        <i />
      </span>
    </span>
  );
}

function ThemePreview({ value }: { readonly value: ThemeValue }) {
  if (value === "system") return <SystemPreview />;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative block h-15 w-24 overflow-hidden rounded-md border border-edge",
        PREVIEW_BASE,
        value === "light" ? LIGHT_PREVIEW : DARK_PREVIEW,
      )}
    >
      <span />
      <i />
    </span>
  );
}

interface ThemeOptionProps {
  readonly option: ThemeValue;
  readonly isSelected: boolean;
  readonly onSelect: () => void;
  readonly onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
}

function ThemeOption({
  option,
  isSelected,
  onSelect,
  onKeyDown,
}: ThemeOptionProps) {
  const t = useTranslations("settings.appearance");
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      tabIndex={isSelected ? 0 : -1}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={cn(
        "flex flex-col items-center gap-2 rounded-lg p-2 text-xs outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
        isSelected ? "ring-2 ring-brand" : "hover:bg-field-hover",
      )}
    >
      <ThemePreview value={option} />
      <span className="flex items-center gap-1 font-medium">
        {isSelected && (
          <Check aria-hidden="true" className="size-3.5 text-brand" />
        )}
        {t(`themes.${option}`)}
      </span>
    </button>
  );
}

function moveThemeFocus(
  event: React.KeyboardEvent<HTMLButtonElement>,
  index: number,
  setTheme: (theme: ThemeValue) => void,
) {
  const step = Object.hasOwn(ARROW_STEPS, event.key)
    ? ARROW_STEPS[event.key]
    : undefined;
  if (step === undefined) return;
  event.preventDefault();
  const nextIndex =
    (index + step + THEME_OPTIONS.length) % THEME_OPTIONS.length;
  const nextTheme = THEME_OPTIONS[nextIndex];
  if (nextTheme === undefined) return;
  setTheme(nextTheme);
  event.currentTarget.parentElement
    ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    [nextIndex]?.focus();
}

export function AppearanceSettings() {
  const t = useTranslations("settings.appearance");
  const { theme, setTheme } = useTheme();

  const currentTheme = theme ?? "system";

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => moveThemeFocus(event, index, setTheme);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">{t("title")}</h2>
        <p className="text-xs text-subtle">{t("description")}</p>
      </div>
      <div
        role="radiogroup"
        aria-label={t("theme")}
        className="grid max-w-md grid-cols-3 gap-3"
      >
        {THEME_OPTIONS.map((option, index) => (
          <ThemeOption
            key={option}
            option={option}
            isSelected={currentTheme === option}
            onSelect={() => setTheme(option)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          />
        ))}
      </div>
      <div className="flex max-w-md items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium">{t("language")}</p>
          <p className="text-2xs text-subtle">{t("languageDescription")}</p>
        </div>
        <LocaleSwitcher />
      </div>
    </div>
  );
}
