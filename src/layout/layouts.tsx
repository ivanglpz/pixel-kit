import { AppBar } from "@/editor/shell";

import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import type React from "react";

const jkrt = Plus_Jakarta_Sans({ subsets: ["latin"] });

export type LayoutKey = "App" | "Editor" | "Default";

interface LayoutProps {
  children: ReactNode;
}

const App: React.FC<LayoutProps> = ({ children }) => (
  <main
    className={`${jkrt.className} bg-bg h-dvh w-full overflow-hidden flex flex-col`}
  >
    <AppBar />
    <div className="grid grid-cols-1 h-full overflow-hidden">{children}</div>
  </main>
);
const Editor: React.FC<LayoutProps> = ({ children }) => (
  <div
    className={`${jkrt.className} bg-bg h-dvh w-full overflow-hidden flex flex-col`}
  >
    <AppBar />

    {children}
  </div>
);
const Default: React.FC<LayoutProps> = ({ children }) => <>{children}</>;

export const Layout: Record<LayoutKey, React.FC<LayoutProps>> = {
  App,
  Editor,
  Default,
};
