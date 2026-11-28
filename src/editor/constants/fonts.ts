import type { FontWeight } from "../core/types";

interface FontOption<Value extends string> {
  readonly id: string;
  readonly label: string;
  readonly value: Value;
}

export const fontFamilyOptions: readonly FontOption<string>[] = [
  { id: "font-Arial", label: "Arial", value: "Arial" },
  { id: "font-roboto", label: "Roboto", value: "Roboto" },
  { id: "font-opensans", label: "Open Sans", value: "Open Sans" },
];

export const fontWeightOptions: readonly FontOption<FontWeight>[] = [
  { id: "font-weight-lighter", label: "Lighter", value: "lighter" },
  { id: "font-weight-normal", label: "Normal", value: "normal" },
  { id: "font-weight-medium", label: "Medium", value: "500" },
  { id: "font-weight-semi-bold", label: "Semi Bold", value: "600" },
  { id: "font-weight-bold", label: "Bold", value: "bold" },
  { id: "font-weight-bolder", label: "Bolder", value: "bolder" },
];
