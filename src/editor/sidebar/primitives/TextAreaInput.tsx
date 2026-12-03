import { MIXED, type MaybeMixed } from "../../bridge/selectors";
import { useDraftValue } from "./useDraftValue";
import { useTranslations } from "next-intl";

interface TextAreaInputProps {
  readonly "aria-label": string;
  readonly value: MaybeMixed<string>;
  readonly onCommit: (value: string) => void;
  readonly rows: number;
}

export function TextAreaInput({
  "aria-label": ariaLabel,
  value,
  onCommit,
  rows,
}: TextAreaInputProps) {
  const t = useTranslations("editor.fields");
  const draft = useDraftValue(value === MIXED ? "" : value, onCommit);

  return (
    <textarea
      aria-label={ariaLabel}
      rows={rows}
      placeholder={value === MIXED ? t("mixed") : undefined}
      value={draft.displayed}
      onChange={(event) => draft.change(event.target.value)}
      onBlur={draft.commit}
      onKeyDown={(event) => {
        if (event.key === "Escape") draft.discard();
      }}
      className="w-full min-w-0 resize-y rounded-md bg-field px-2 py-1.5 text-xs text-text outline-none transition-colors duration-100 placeholder:text-subtle hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
    />
  );
}
