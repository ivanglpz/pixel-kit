import { Clipboard, DropletOff } from "lucide-react";
import { toast } from "sonner";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "../../components/input";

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
            <IconButton
              aria-label="Copy color"
              size="icon-xs"
              onClick={handleCopy}
            >
              <Clipboard />
            </IconButton>

            <IconButton
              aria-label="Set transparent"
              size="icon-xs"
              onClick={() => onChange("transparent")}
            >
              <DropletOff />
            </IconButton>
          </div>
        </section>
      </Input.Grid>
    </Input.Container>
  );
}
