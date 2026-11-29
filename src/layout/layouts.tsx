import { PrivatePageHead } from "@/components/seo";
import { AppBar } from "@/editor/shell";
import { useTranslations } from "next-intl";

import type { ReactNode } from "react";
import type React from "react";

export type LayoutKey = "App" | "Editor" | "Default";

interface LayoutProps {
  children: ReactNode;
}

const App: React.FC<LayoutProps> = ({ children }) => {
  const t = useTranslations("seo.app");
  return (
    <main className="bg-bg h-dvh w-full overflow-hidden flex flex-col">
      <PrivatePageHead title={t("title")} />
      <AppBar />
      <div className="grid grid-cols-1 h-full overflow-hidden">{children}</div>
    </main>
  );
};
const Editor: React.FC<LayoutProps> = ({ children }) => {
  const t = useTranslations("seo.editor");
  return (
    <div className="bg-bg h-dvh w-full overflow-hidden flex flex-col">
      <PrivatePageHead title={t("fallbackTitle")} />
      <AppBar />

      {children}
    </div>
  );
};
const Default: React.FC<LayoutProps> = ({ children }) => <>{children}</>;

export const Layout: Record<LayoutKey, React.FC<LayoutProps>> = {
  App,
  Editor,
  Default,
};
