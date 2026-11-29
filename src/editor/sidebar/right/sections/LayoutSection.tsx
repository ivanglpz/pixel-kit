import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRight,
  ArrowRightToLine,
  ArrowUpToLine,
  Columns,
  CornerRightDown,
  Maximize,
  Minus,
  Plus,
} from "lucide-react";
import { DEFAULT_PRECISION } from "../../../utils/format-number";
import { IconButton } from "@/components/ui/icon-button";
import { MIXED } from "../../../bridge/selectors";
import { useSelectedValue } from "../../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../../bridge/useUpdateNodes";
import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { SegmentedControl } from "../../primitives/SegmentedControl";
import { fieldBindTargets } from "../../../utils/variables";
import { ApplyVariableButton } from "../fields/ApplyVariableButton";
import { SelectedNumberInput } from "../fields/SelectedNumberInput";
import { VariableBoundField } from "../fields/VariableBoundField";
import { SideValuesField } from "../fields/SideValuesField";
import { LayoutAlignmentGrid } from "./LayoutAlignmentGrid";

const MAX_SPACING = 9999;
const DIRECTION_OPTIONS = [
  { value: "column", label: "Vertical direction", icon: <ArrowDown /> },
  { value: "row", label: "Horizontal direction", icon: <ArrowRight /> },
] as const;
const PADDING_SIDES = [
  {
    propKey: "paddingTop",
    label: <ArrowUpToLine />,
    ariaLabel: "Top padding",
  },
  {
    propKey: "paddingRight",
    label: <ArrowRightToLine />,
    ariaLabel: "Right padding",
  },
  {
    propKey: "paddingBottom",
    label: <ArrowDownToLine />,
    ariaLabel: "Bottom padding",
  },
  {
    propKey: "paddingLeft",
    label: <ArrowLeftToLine />,
    ariaLabel: "Left padding",
  },
] as const;
const PADDING_UNIFORM = {
  propKey: "padding",
  label: <Maximize />,
  ariaLabel: "Padding",
} as const;
const GAP_FIELD = { propKey: "gap", ariaLabel: "Gap" } as const;

function DirectionControl() {
  const updateSelected = useUpdateSelected();

  const flexDirection = useSelectedValue("flexDirection");

  return (
    <SegmentedControl
      aria-label="Direction"
      value={flexDirection === MIXED ? null : flexDirection}
      options={DIRECTION_OPTIONS}
      onChange={(next) => updateSelected({ flexDirection: next })}
    />
  );
}

function WrapToggle() {
  const updateSelected = useUpdateSelected();

  const flexWrap = useSelectedValue("flexWrap");

  const isWrapped = flexWrap === "wrap";

  return (
    <IconButton
      aria-label="Wrap"
      pressed={isWrapped}
      onClick={() =>
        updateSelected({ flexWrap: isWrapped ? "nowrap" : "wrap" })
      }
    >
      <CornerRightDown />
    </IconButton>
  );
}

export function LayoutSection() {
  const updateSelected = useUpdateSelected();

  const isLayout = useSelectedValue("isLayout") === true;
  const isIndividualPadding = useSelectedValue("isAllPadding") === true;

  const spacingTargets = fieldBindTargets([
    GAP_FIELD,
    ...(isIndividualPadding ? PADDING_SIDES : [PADDING_UNIFORM]),
  ]);

  return (
    <PropertySection
      title="Layout"
      actions={
        <>
          {isLayout ? <ApplyVariableButton targets={spacingTargets} /> : null}
          <IconButton
            aria-label={isLayout ? "Remove auto layout" : "Add auto layout"}
            size="icon-xs"
            onClick={() => updateSelected({ isLayout: !isLayout })}
          >
            {isLayout ? <Minus /> : <Plus />}
          </IconButton>
        </>
      }
    >
      {isLayout ? (
        <>
          <PropertyRow>
            <DirectionControl />
            <div>
              <WrapToggle />
            </div>
          </PropertyRow>
          <PropertyRow>
            <LayoutAlignmentGrid />
            <div>
              <VariableBoundField prop="gap" label="Gap">
                <SelectedNumberInput
                  propKey="gap"
                  label={<Columns />}
                  aria-label="Gap"
                  min={0}
                  max={MAX_SPACING}
                  step={1}
                  precision={DEFAULT_PRECISION}
                />
              </VariableBoundField>
            </div>
          </PropertyRow>
          <SideValuesField
            modeKey="isAllPadding"
            modeLabel="Individual padding"
            uniform={PADDING_UNIFORM}
            sides={PADDING_SIDES}
            min={0}
            max={MAX_SPACING}
          />
        </>
      ) : null}
    </PropertySection>
  );
}
