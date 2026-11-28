import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { useTheme } from "next-themes";

const THEME_OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

const ARROW_STEPS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

const LIGHT_PREVIEW = "bg-neutral-200 [&>span]:bg-white [&>i]:bg-neutral-100";
const DARK_PREVIEW =
  "bg-neutral-900 [&>span]:bg-neutral-800 [&>i]:bg-neutral-700";

type ThemeValue = (typeof THEME_OPTIONS)[number]["value"];

function ThemePreview({ value }: { readonly value: ThemeValue }) {
  if (value === "system") {
    return (
      <span
        aria-hidden="true"
        className="relative block h-15 w-24 overflow-hidden rounded-md border border-edge"
      >
        <span
          className={cn(
            "absolute inset-0 [clip-path:polygon(0_0,100%_0,0_100%)] [&>span]:absolute [&>span]:inset-y-2 [&>span]:left-2 [&>span]:w-6 [&>span]:rounded-sm [&>i]:absolute [&>i]:inset-y-2 [&>i]:right-2 [&>i]:left-10 [&>i]:rounded-sm",
            LIGHT_PREVIEW,
          )}
        >
          <span />
          <i />
        </span>
        <span
          className={cn(
            "absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)] [&>span]:absolute [&>span]:inset-y-2 [&>span]:left-2 [&>span]:w-6 [&>span]:rounded-sm [&>i]:absolute [&>i]:inset-y-2 [&>i]:right-2 [&>i]:left-10 [&>i]:rounded-sm",
            DARK_PREVIEW,
          )}
        >
          <span />
          <i />
        </span>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative block h-15 w-24 overflow-hidden rounded-md border border-edge [&>span]:absolute [&>span]:inset-y-2 [&>span]:left-2 [&>span]:w-6 [&>span]:rounded-sm [&>i]:absolute [&>i]:inset-y-2 [&>i]:right-2 [&>i]:left-10 [&>i]:rounded-sm",
        value === "light" ? LIGHT_PREVIEW : DARK_PREVIEW,
      )}
    >
      <span />
      <i />
    </span>
  );
}

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();

  const currentTheme = theme ?? "system";

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (!Object.hasOwn(ARROW_STEPS, event.key)) return;
    event.preventDefault();
    const nextIndex =
      (index + ARROW_STEPS[event.key] + THEME_OPTIONS.length) %
      THEME_OPTIONS.length;
    setTheme(THEME_OPTIONS[nextIndex].value);
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
      [nextIndex]?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">Appearance</h2>
        <p className="text-xs text-subtle">
          Choose how Pixel Kit looks on this device.
        </p>
      </div>
      <div
        role="radiogroup"
        aria-label="Theme"
        className="grid max-w-md grid-cols-3 gap-3"
      >
        {THEME_OPTIONS.map((option, index) => {
          const isSelected = currentTheme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setTheme(option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-lg p-2 text-xs outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
                isSelected ? "ring-2 ring-brand" : "hover:bg-field-hover",
              )}
            >
              <ThemePreview value={option.value} />
              <span className="flex items-center gap-1 font-medium">
                {isSelected && (
                  <Check aria-hidden="true" className="size-3.5 text-brand" />
                )}
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
