import { ArrowUp, Expand, Sliders } from "lucide-react";
import { useSelectedProps } from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { Input } from "../../components/input";
import { constants } from "../../constants/color";
import { IconToggleButton } from "./IconToggleButton";
import { NumberField } from "./NumberField";
import { commonStyles } from "./styles";

export function PaddingSection() {
  const updateSelected = useUpdateSelected();

  const {
    isAllPadding,
    padding,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
  } = useSelectedProps();

  const sides = [
    {
      value: paddingTop,
      onChange: (next: number) => updateSelected({ paddingTop: next }),
    },
    {
      value: paddingRight,
      onChange: (next: number) => updateSelected({ paddingRight: next }),
    },
    {
      value: paddingBottom,
      onChange: (next: number) => updateSelected({ paddingBottom: next }),
    },
    {
      value: paddingLeft,
      onChange: (next: number) => updateSelected({ paddingLeft: next }),
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Input.Label text="Padding" />
        <div className="grid grid-cols-[1fr_30px] gap-1.5">
          <Input.Container>
            <Input.Grid>
              <Input.IconContainer>
                <Expand size={constants.icon.size} />
              </Input.IconContainer>
              {isAllPadding ? (
                <Input.Label text="Mixed" />
              ) : (
                <Input.Number
                  value={padding}
                  onChange={(next) => updateSelected({ padding: next })}
                  min={0}
                  max={9999}
                  step={1}
                />
              )}
            </Input.Grid>
          </Input.Container>
          <IconToggleButton
            icon={Sliders}
            label="Individual padding"
            isActive={isAllPadding}
            onClick={() => updateSelected({ isAllPadding: !isAllPadding })}
          />
        </div>
      </div>

      {isAllPadding ? (
        <div className={`grid flex-col ${commonStyles.twoColumnGrid}`}>
          {sides.map((side, index) => (
            <NumberField
              key={`padding-${index}`}
              icon={<ArrowUp size={constants.icon.size} />}
              value={side.value}
              onChange={side.onChange}
              min={0}
              max={9999}
              step={1}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}
