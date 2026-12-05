export const CODE_FORMATS = ["react", "html"] as const;
export type CodeFormat = (typeof CODE_FORMATS)[number];

export type Declaration = readonly [property: string, value: string];

export type Attribute = readonly [name: string, value: string];

export type MarkupBody =
  | { readonly kind: "empty" }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "children"; readonly children: readonly Markup[] };

export interface Markup {
  readonly tag: string;
  readonly attributes: readonly Attribute[];
  readonly declarations: readonly Declaration[];
  readonly body: MarkupBody;
  readonly warnings: readonly string[];
}

export interface CodeFont {
  readonly family: string;
  readonly weights: readonly number[];
}

export interface CodeExport {
  readonly code: string;
  readonly format: CodeFormat;
  readonly layerCount: number;
  readonly fonts: readonly CodeFont[];
  readonly warnings: readonly string[];
  readonly missingIds: readonly string[];
}

export interface CodeExportOptions {
  readonly format: CodeFormat;
  readonly rootIds: readonly string[] | null;
  readonly componentName: string;
}
