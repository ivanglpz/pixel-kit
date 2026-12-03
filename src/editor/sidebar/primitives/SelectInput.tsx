import { ChevronDown } from "lucide-react";
import { MIXED, type MaybeMixed } from "../../bridge/selectors";
import { useTranslations } from "next-intl";

interface SelectOption<Value extends string> {
  readonly id: string;
  readonly label: string;
  readonly value: Value;
}

interface SelectInputProps<Value extends string> {
  readonly "aria-label": string;
  readonly value: MaybeMixed<Value>;
  readonly options: readonly SelectOption<Value>[];
  readonly onChange: (value: Value) => void;
  readonly disabled: boolean;
}

const MIXED_OPTION_VALUE = "";

export function SelectInput<Value extends string>({
  "aria-label": ariaLabel,
  value,
  options,
  onChange,
  disabled,
}: SelectInputProps<Value>) {
  const t = useTranslations("editor.fields");
  const handleChange = (text: string) => {
    const picked = options.find((option) => option.value === text) ?? null;
    if (picked !== null) onChange(picked.value);
  };

  return (
    <div className="relative h-7 min-w-0">
      <select
        aria-label={ariaLabel}
        disabled={disabled}
        value={value === MIXED ? MIXED_OPTION_VALUE : value}
        onChange={(event) => handleChange(event.target.value)}
        className="h-full w-full appearance-none rounded-md bg-field pl-2 pr-6 text-xs text-text outline-none transition-colors duration-100 hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-50 motion-reduce:transition-none"
      >
        {value === MIXED ? (
          <option value={MIXED_OPTION_VALUE} disabled>
            {t("mixed")}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.id} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-subtle"
      />
    </div>
  );
}
