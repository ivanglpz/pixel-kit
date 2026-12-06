export type EmbedProps =
  | { readonly kind: "ready"; readonly token: string }
  | { readonly kind: "expired" }
  | { readonly kind: "invalid" };
