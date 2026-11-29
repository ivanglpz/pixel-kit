import type { LiveBoundsKey } from "../../../bridge/selectors";
import { useSelectedLiveBound } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { NumberInput } from "../../primitives/NumberInput";
import { useTranslations } from "next-intl";

interface LiveBoundInputProps {
  bound: Exclude<LiveBoundsKey, "rotation">;
  label: string;
  "aria-label": string;
  isFilled: boolean;
}

export function LiveBoundInput({
  bound,
  label,
  "aria-label": ariaLabel,
  isFilled,
}: LiveBoundInputProps) {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();

  const value = useSelectedLiveBound(bound);

  return (
    <NumberInput
      aria-label={ariaLabel}
      label={label}
      value={value}
      min={null}
      max={null}
      step={1}
      precision={DEFAULT_PRECISION}
      unit={null}
      disabledLabel={isFilled ? t("filled") : null}
      onCommit={(next) => updateSelected({ [bound]: next })}
    />
  );
}
