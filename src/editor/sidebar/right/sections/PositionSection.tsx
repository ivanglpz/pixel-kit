import { PropertyRow } from "../../primitives/PropertyRow";
import { PropertySection } from "../../primitives/PropertySection";
import { LiveBoundInput } from "../fields/LiveBoundInput";

export function PositionSection() {
  return (
    <PropertySection title="Position">
      <PropertyRow>
        <LiveBoundInput
          bound="x"
          label="X"
          aria-label="X position"
          isFilled={false}
        />
        <LiveBoundInput
          bound="y"
          label="Y"
          aria-label="Y position"
          isFilled={false}
        />
      </PropertyRow>
    </PropertySection>
  );
}
