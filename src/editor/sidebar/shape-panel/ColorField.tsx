import { Clipboard, DropletOff } from "lucide-react";
import { toast } from "sonner";
import { Input } from "../../components/input";
import { constants } from "../../constants/color";

interface ColorFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

function formatColorLabel(value: string): string {
  return value === "transparent"
    ? "Transparent"
    : `#${value.replace(/#/, "") || "ffffff"}`;
}

export function ColorField({ id, value, onChange }: ColorFieldProps) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        value === "transparent" ? "transparent" : `#${value.replace(/#/, "")}`,
      );
      toast.success("Color copied to clipboard");
    } catch {
      toast.error("Failed to copy color");
    }
  };

  return (
    <Input.Container>
      <Input.Grid>
        <Input.IconContainer>
          <Input.Color id={id} value={value} onChange={onChange} />
        </Input.IconContainer>

        <section className="flex flex-row justify-between items-center gap-2">
          <label htmlFor={id}>
            <Input.Label text={formatColorLabel(value)} />
          </label>
          <div className="flex flex-row justify-between items-center gap-2">
            <button type="button" onClick={handleCopy}>
              <Clipboard size={constants.icon.size} />
            </button>

            <button type="button" onClick={() => onChange("transparent")}>
              <DropletOff size={constants.icon.size} />
            </button>
          </div>
        </section>
      </Input.Grid>
    </Input.Container>
  );
}
