import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog } from "@/editor/components/dialog";

import { editorSessions } from "@/editor/bridge/registry";
import { UnsavedChangesDialog } from "@/editor/components/UnsavedChangesDialog";
import { useUnsavedGuard } from "@/editor/hooks/useUnsavedGuard";
import { useUser } from "@/hooks/useUser";
import { useQueryClient } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { LogOut, Settings, Twitter } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { SettingsSection } from "./settings-section";

export const Profile = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useUser();
  const [dialogSettings, setDialogSettings] = useState(false);

  const unsavedGuard = useUnsavedGuard();

  const logout = () => {
    editorSessions.clear();
    queryClient.clear();
    Cookies.remove("accessToken");
    router.replace("/");
  };

  const handleLogout = () =>
    unsavedGuard.guard(editorSessions.getSnapshot().liveIds, logout);

  return (
    <>
      <Dialog.Provider
        visible={dialogSettings}
        onClose={() => {
          setDialogSettings(false);
        }}
      >
        <Dialog.Area>
          <section className=" flex flex-col w-full h-full max-w-[800px] max-h-[620px] bg-neutral-100 dark:bg-neutral-800 p-4 rounded-lg border-1 overflow-hidden">
            <Dialog.Header>
              <p className="font-bold">Settings</p>
              <Dialog.Close
                onClose={() => {
                  setDialogSettings(false);
                }}
              />
            </Dialog.Header>
            <SettingsSection />
          </section>
        </Dialog.Area>
      </Dialog.Provider>
      <DropdownMenu>
        <DropdownMenuTrigger>
          <div className="flex items-center justify-center cursor-pointer">
            <img
              src={user?.data?.user?.photoUrl || "./default_bg.png"}
              alt="Avatar"
              className="w-8 h-8 rounded-full object-cover"
            />
          </div>
        </DropdownMenuTrigger>

        <DropdownMenuContent className="w-56" align="end">
          <DropdownMenuLabel className="flex items-center gap-2">
            <img
              src={user?.data?.user?.photoUrl || "./default_bg.png"}
              alt="Avatar"
              className="w-8 h-8 rounded-full object-cover"
            />
            <div className="flex flex-col">
              <p className=" font-bold">
                {user.data?.user?.fullName || "User"}
              </p>
              <p className="opacity-75">{user.data?.user?.email}</p>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onSelect={(event) => {
              // router.push("/app/settings");
              setDialogSettings(true);
            }}
            className="flex items-center gap-2"
          >
            <Settings />
            Settings
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <Link
              href="https://twitter.com/ivanglpz"
              target="_blank"
              className="flex items-center w-full gap-2"
            >
              <Twitter />
              Follow Ivanglpz
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleLogout} className="flex gap-2">
            <LogOut />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <UnsavedChangesDialog
        open={unsavedGuard.isBlocked}
        onCancel={unsavedGuard.cancel}
        onDiscard={unsavedGuard.discard}
      />
    </>
  );
};
