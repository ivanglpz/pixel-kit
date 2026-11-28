import { AppBar } from "@/editor/shell";

import { User } from "lucide-react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useRouter } from "next/router";
import type { ReactNode } from "react";
import type React from "react";

const jkrt = Plus_Jakarta_Sans({ subsets: ["latin"] });

export type LayoutKey = "App" | "Editor" | "Default" | "Settings";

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
const Settings: React.FC<LayoutProps> = ({ children }) => {
  const router = useRouter();
  return (
    <div
      className={`${jkrt.className} bg-bg h-dvh w-full overflow-hidden flex flex-col`}
    >
      <AppBar />
      <section className="p-3 gap-4.5 flex flex-col overflow-hidden h-full">
        <div className="grid grid-cols-[220px_1fr] h-full overflow-hidden">
          <aside className="h-full w-full border-r flex flex-col items-start p-2">
            <p className="pb-4">
              <strong className="text-lg">Settings</strong>
            </p>
            <p className="text-xs opacity-75">User settings</p>
            <button
              onClick={() => {
                void router.push("/app/settings");
              }}
              className="w-full cursor-pointer flex items-center gap-2 justify-start py-3"
            >
              <User size={18} />
              <p className="text-sm">Account</p>
            </button>
          </aside>
          {children}
        </div>
      </section>
    </div>
  );
};

const Default: React.FC<LayoutProps> = ({ children }) => <>{children}</>;

export const Layout: Record<LayoutKey, React.FC<LayoutProps>> = {
  App,
  Editor,
  Default,
  Settings,
};
