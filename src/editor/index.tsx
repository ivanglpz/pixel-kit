import dynamic from "next/dynamic";

export { PublicOrganizationContext } from "./public/PublicOrganizationContext";

export const PixelKitPublicApp = dynamic(
  () => import("./public/PublicView").then((module) => module.PublicView),
  {
    ssr: false,
  },
);

export const PixelKitEmbedApp = dynamic(
  () => import("./public/EmbedView").then((module) => module.EmbedView),
  {
    ssr: false,
  },
);

export const PixelEditorApp = dynamic(
  () => import("./components/EditorView").then((module) => module.EditorView),
  {
    ssr: false,
  },
);

export const PixelGuestEditorApp = dynamic(
  () =>
    import("@/editor/guest/components/GuestEditorView").then(
      (module) => module.GuestEditorView,
    ),
  {
    ssr: false,
  },
);

export const PixelGuestImportApp = dynamic(
  () =>
    import("@/editor/guest/components/GuestImportView").then(
      (module) => module.GuestImportView,
    ),
  {
    ssr: false,
  },
);
