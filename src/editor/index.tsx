import dynamic from "next/dynamic";

export { PublicOrganizationContext } from "./public/PublicOrganizationContext";

export const PixelKitPublicApp = dynamic(
  () => import("./public/PublicView").then((module) => module.PublicView),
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
