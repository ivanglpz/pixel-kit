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
import type { BindableProp } from "../../../variables";
import { ApplyVariableButton } from "../fields/ApplyVariableButton";
import { SelectedNumberInput } from "../fields/SelectedNumberInput";
import { VariableBoundField } from "../fields/VariableBoundField";
import { SideValuesField } from "../fields/SideValuesField";
import { LayoutAlignmentGrid } from "./LayoutAlignmentGrid";
import { useTranslations } from "next-intl";

const MAX_SPACING = 9999;
const DIRECTION_OPTIONS = [
  { value: "column", icon: <ArrowDown /> },
  { value: "row", icon: <ArrowRight /> },
] as const;
const PADDING_SIDES = [
  {
    propKey: "paddingTop",
    label: <ArrowUpToLine />,
  },
  {
    propKey: "paddingRight",
    label: <ArrowRightToLine />,
  },
  {
    propKey: "paddingBottom",
    label: <ArrowDownToLine />,
  },
  {
    propKey: "paddingLeft",
    label: <ArrowLeftToLine />,
  },
] as const;
const PADDING_UNIFORM = {
  propKey: "padding",
  label: <Maximize />,
} as const;

function DirectionControl() {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();

  const flexDirection = useSelectedValue("flexDirection");

  const options = DIRECTION_OPTIONS.map((option) => ({
    ...option,
    label: t(`directions.${option.value}`),
  }));

  return (
    <SegmentedControl
      aria-label={t("direction")}
      value={flexDirection === MIXED ? null : flexDirection}
      options={options}
      onChange={(next) => updateSelected({ flexDirection: next })}
    />
  );
}

function WrapToggle() {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();

  const flexWrap = useSelectedValue("flexWrap");

  const isWrapped = flexWrap === "wrap";

  return (
    <IconButton
      aria-label={t("wrap")}
      pressed={isWrapped}
      onClick={() =>
        updateSelected({ flexWrap: isWrapped ? "nowrap" : "wrap" })
      }
    >
      <CornerRightDown />
    </IconButton>
  );
}

function spacingTargetsFor(isIndividualPadding: boolean) {
  const targets: readonly BindableProp[] = [
    "gap",
    ...(isIndividualPadding
      ? PADDING_SIDES.map((side) => side.propKey)
      : [PADDING_UNIFORM.propKey]),
  ];
  return targets;
}

export function LayoutSection() {
  const t = useTranslations("editor.inspector");
  const updateSelected = useUpdateSelected();
  const isLayout = useSelectedValue("isLayout") === true;
  const isIndividualPadding = useSelectedValue("isAllPadding") === true;

  return (
    <PropertySection
      title={t("layout")}
      actions={
        <>
          {isLayout ? (
            <ApplyVariableButton
              targets={spacingTargetsFor(isIndividualPadding)}
            />
          ) : null}
          <IconButton
            aria-label={isLayout ? t("removeAutoLayout") : t("addAutoLayout")}
            size="icon-xs"
            onClick={() => updateSelected({ isLayout: !isLayout })}
          >
            {isLayout ? <Minus /> : <Plus />}
          </IconButton>
        </>
      }
    >
      {isLayout ? <LayoutControls /> : null}
    </PropertySection>
  );
}

function LayoutControls() {
  const t = useTranslations("editor.inspector");
  const tProps = useTranslations("editor.props");

  return (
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
          <VariableBoundField prop="gap">
            <SelectedNumberInput
              propKey="gap"
              label={<Columns />}
              aria-label={tProps("gap")}
              min={0}
              max={MAX_SPACING}
              step={1}
              precision={DEFAULT_PRECISION}
              unit="px"
            />
          </VariableBoundField>
        </div>
      </PropertyRow>
      <SideValuesField
        modeKey="isAllPadding"
        modeLabel={t("individualPadding")}
        uniform={PADDING_UNIFORM}
        sides={PADDING_SIDES}
        min={0}
        max={MAX_SPACING}
      />
    </>
  );
}
