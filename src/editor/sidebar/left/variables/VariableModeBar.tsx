import { Settings2 } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import type { VariableCollection } from "../../../variables";
import { SegmentedControl } from "../../primitives/SegmentedControl";

interface VariableModeBarProps {
  readonly collection: VariableCollection | null;
  readonly modeId: string | null;
  readonly canEdit: boolean;
  readonly onModeChange: (modeId: string) => void;
  readonly onManage: () => void;
}

export function VariableModeBar({
  collection,
  modeId,
  canEdit,
  onModeChange,
  onManage,
}: VariableModeBarProps) {
  const modes = collection === null ? [] : collection.modes;
  const activeMode = modes.find((mode) => mode.id === modeId) ?? null;
  const options = modes.map((mode) => ({
    value: mode.id,
    label: mode.name,
    icon: null,
  }));

  return (
    <div className="flex h-7 items-center gap-2">
      {modes.length > 1 ? (
        <>
          <span className="shrink-0 text-2xs text-subtle">Mode</span>
          <div className="min-w-0 flex-1">
            {canEdit ? (
              <SegmentedControl
                aria-label="Preview mode"
                value={modeId}
                options={options}
                onChange={onModeChange}
              />
            ) : null}
            {!canEdit && activeMode !== null ? (
              <p className="truncate text-xs text-text">{activeMode.name}</p>
            ) : null}
          </div>
          <span aria-live="polite" className="sr-only">
            {activeMode === null ? null : `Previewing ${activeMode.name} mode`}
          </span>
        </>
      ) : (
        <div className="flex-1" />
      )}
      <IconButton
        aria-label="Manage variables"
        size="icon-xs"
        onClick={onManage}
      >
        <Settings2 aria-hidden="true" />
      </IconButton>
    </div>
  );
}
