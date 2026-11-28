import dynamic from "next/dynamic";
import { EditorView } from "./components/EditorView";
import { PublicView } from "./public/PublicView";

export const PixelKitPublicApp = dynamic(Promise.resolve(PublicView), {
  ssr: false,
});

export const PixelEditorApp = dynamic(Promise.resolve(EditorView), {
  ssr: false,
});
