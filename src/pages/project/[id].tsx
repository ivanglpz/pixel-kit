import "@/db/schemas/users";
import { PixelKitPublicApp } from "@/editor";

const PageEditor = () => {
  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden">
      <PixelKitPublicApp />
    </div>
  );
};

export default PageEditor;
