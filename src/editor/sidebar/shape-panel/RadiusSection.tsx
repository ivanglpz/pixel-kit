import {
  Blend,
  CornerDownLeft,
  CornerDownRight,
  CornerUpLeft,
  CornerUpRight,
  Expand,
  Sliders,
} from "lucide-react";
import {
  useSelectedKind,
  useSelectedProps,
} from "../../bridge/useSelectedProps";
import { useUpdateSelected } from "../../bridge/useUpdateNodes";
import { Input } from "../../components/input";
import { constants } from "../../constants/color";
import { IconToggleButton } from "./IconToggleButton";
import { NumberField } from "./NumberField";
import { commonStyles } from "./styles";

export function RadiusSection() {
  const updateSelected = useUpdateSelected();

  const kind = useSelectedKind();
  const {
    opacity,
    isAllBorderRadius,
    borderRadius,
    borderTopLeftRadius,
    borderTopRightRadius,
    borderBottomLeftRadius,
    borderBottomRightRadius,
  } = useSelectedProps();

  const hasRadius = kind === "FRAME" || kind === "IMAGE";

  const corners = [
    {
      id: "top-left",
      icon: CornerUpLeft,
      value: borderTopLeftRadius,
      onChange: (next: number) => updateSelected({ borderTopLeftRadius: next }),
    },
    {
      id: "top-right",
      icon: CornerUpRight,
      value: borderTopRightRadius,
      onChange: (next: number) =>
        updateSelected({ borderTopRightRadius: next }),
    },
    {
      id: "bottom-left",
      icon: CornerDownLeft,
      value: borderBottomLeftRadius,
      onChange: (next: number) =>
        updateSelected({ borderBottomLeftRadius: next }),
    },
    {
      id: "bottom-right",
      icon: CornerDownRight,
      value: borderBottomRightRadius,
      onChange: (next: number) =>
        updateSelected({ borderBottomRightRadius: next }),
    },
  ];

  return (
    <section className={commonStyles.container}>
      <p className={commonStyles.sectionTitle}>Appearance</p>
      <div className={commonStyles.twoColumnGrid}>
        <NumberField
          icon={<Blend size={constants.icon.size} />}
          value={opacity}
          onChange={(next) => updateSelected({ opacity: next })}
          min={0}
          max={1}
          step={0.1}
        />
      </div>
      {hasRadius ? (
        <>
          <div className="flex flex-col gap-1.5">
            <Input.Label text="Corner Radius" />
            <div className="grid grid-cols-[1fr_30px] gap-1.5">
              <Input.Container>
                <Input.Grid>
                  <Input.IconContainer>
                    <Expand size={constants.icon.size} />
                  </Input.IconContainer>
                  {isAllBorderRadius ? (
                    <Input.Label text="Mixed" />
                  ) : (
                    <Input.Number
                      value={borderRadius}
                      onChange={(next) =>
                        updateSelected({ borderRadius: next })
                      }
                      min={0}
                      max={9999}
                      step={1}
                    />
                  )}
                </Input.Grid>
              </Input.Container>
              <IconToggleButton
                icon={Sliders}
                isActive={isAllBorderRadius}
                onClick={() =>
                  updateSelected({ isAllBorderRadius: !isAllBorderRadius })
                }
              />
            </div>
          </div>
          {isAllBorderRadius ? (
            <div className="grid flex-col gap-1.5 grid-cols-2">
              {corners.map((corner) => (
                <NumberField
                  key={corner.id}
                  icon={<corner.icon size={constants.icon.size} />}
                  value={corner.value}
                  onChange={corner.onChange}
                  min={0}
                  max={9999}
                  step={1}
                />
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
