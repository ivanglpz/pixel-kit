import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog } from "@/editor/components/dialog";
import { SettingsSection } from "@/components/settings-section";
import { useUser } from "@/hooks/useUser";
import { ExternalLink, LogOut, Palette, Settings } from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { ProfileAvatar } from "./ProfileAvatar";

const FOLLOW_URL = "https://twitter.com/ivanglpz";

const THEME_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

const ITEM_CLASS = "gap-2 text-xs";

interface ProfileMenuProps {
  readonly onLogout: () => void;
}

export function ProfileMenu({ onLogout }: ProfileMenuProps) {
  const user = useUser();
  const { theme, setTheme } = useTheme();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const profile = user.data?.user ?? null;
  const fullName = profile?.fullName ?? "";
  const email = profile?.email ?? "";
  const currentTheme = theme ?? "system";

  const handleCloseSettings = () => setIsSettingsOpen(false);
  const handleOpenSettings = () => setIsSettingsOpen(true);

  return (
    <>
      <Dialog.Provider visible={isSettingsOpen} onClose={handleCloseSettings}>
        <Dialog.Area>
          <section className="flex h-full max-h-[620px] w-full max-w-[720px] flex-col overflow-hidden rounded-lg border border-edge bg-panel p-4 text-text">
            <Dialog.Header>
              <p className="text-sm font-semibold">Settings</p>
              <Dialog.Close onClose={handleCloseSettings} />
            </Dialog.Header>
            <SettingsSection />
          </section>
        </Dialog.Area>
      </Dialog.Provider>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Account menu"
          className="flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none ring-1 ring-edge transition-shadow hover:ring-2 hover:ring-brand/40 focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
        >
          <ProfileAvatar />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 rounded-lg">
          <DropdownMenuLabel className="flex items-center gap-2 font-normal">
            <ProfileAvatar />
            <div className="flex min-w-0 flex-col">
              <p
                title={fullName}
                className="truncate text-xs font-medium text-text"
              >
                {fullName}
              </p>
              <p title={email} className="truncate text-2xs text-subtle">
                {email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className={ITEM_CLASS}
            onSelect={handleOpenSettings}
          >
            <Settings />
            Settings
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={ITEM_CLASS}>
              <Palette className="size-3.5 text-muted-foreground" />
              Theme
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup
                value={currentTheme}
                onValueChange={setTheme}
              >
                {THEME_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem
                    key={option.value}
                    value={option.value}
                    className="text-xs"
                  >
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem asChild className={ITEM_CLASS}>
            <a href={FOLLOW_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              Follow on X
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className={ITEM_CLASS} onSelect={onLogout}>
            <LogOut />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
