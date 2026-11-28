import { Smile } from "lucide-static";
import type { CreateDefaults } from "../core/interaction/create";
import { SVG } from "../utils/svg";

export const CREATE_DEFAULTS: CreateDefaults = {
  icon: { src: SVG.Encode(Smile), width: 24, height: 24, name: "smile" },
};
