import { ChevronRight, Variable } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBindVariable } from "../../../bridge/useBindVariable";
import { useEditorVariables } from "@/editor/hooks/variables/useEditorVariables";
import { BINDABLE_PROP_TYPES, type BindableProp } from "../../../variables";
import { VariablePickerList } from "../dialogs/VariablePickerList";
import { useTranslations } from "next-intl";

interface ApplyVariableButtonProps {
  readonly targets: readonly BindableProp[];
}

export function ApplyVariableButton({ targets }: ApplyVariableButtonProps) {
  const t = useTranslations("editor.variables.apply");
  const tProps = useTranslations("editor.props");
  const { canEdit } = useEditorVariables();
  const bind = useBindVariable();
  const [isOpen, setIsOpen] = useState(false);
  const [chosen, setChosen] = useState<BindableProp | null>(null);

  const singleTarget = targets.length === 1 ? targets[0] : undefined;
  const target = singleTarget ?? chosen;
  const label =
    singleTarget !== undefined
      ? t("applyTo", { target: tProps(singleTarget).toLowerCase() })
      : t("apply");

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) setChosen(null);
  };

  const handlePick = (variableId: string) => {
    if (target !== null) bind(target, variableId);
    handleOpenChange(false);
  };

  if (!canEdit || targets.length === 0) return null;
  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <IconButton aria-label={label} size="icon-xs">
          <Variable aria-hidden="true" />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        side="left"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className="w-60 p-0"
      >
        {target === null ? (
          <ul aria-label={t("targets")} className="flex flex-col p-1">
            {targets.map((candidate) => (
              <li key={candidate}>
                <button
                  type="button"
                  onClick={() => setChosen(candidate)}
                  className="flex h-7 w-full items-center justify-between rounded-md px-2 text-left text-xs text-text outline-none hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60"
                >
                  {tProps(candidate)}
                  <ChevronRight
                    aria-hidden="true"
                    className="size-3.5 text-subtle"
                  />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <VariablePickerList
            type={BINDABLE_PROP_TYPES[target]}
            currentId={null}
            onPick={handlePick}
            onClose={() => handleOpenChange(false)}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
