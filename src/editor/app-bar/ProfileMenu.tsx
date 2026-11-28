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
import {
  SettingsDialog,
  type SettingsSectionId,
} from "@/components/settings/SettingsDialog";
import { useUser } from "@/hooks/useUser";
import {
  ExternalLink,
  Keyboard,
  LogOut,
  Palette,
  Settings,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useRef, useState } from "react";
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

  const triggerRef = useRef<HTMLButtonElement>(null);

  const [settings, setSettings] = useState<{
    readonly isOpen: boolean;
    readonly section: SettingsSectionId;
  }>({ isOpen: false, section: "profile" });

  const profile = user.data ?? null;
  const fullName = profile?.fullName ?? "";
  const email = profile?.email ?? "";
  const currentTheme = theme ?? "system";
  const currentThemeLabel =
    THEME_OPTIONS.find((option) => option.value === currentTheme)?.label ??
    "System";

  const handleOpenSettings = () =>
    setSettings({ isOpen: true, section: "profile" });
  const handleOpenShortcuts = () =>
    setSettings({ isOpen: true, section: "shortcuts" });
  const handleSettingsOpenChange = (isOpen: boolean) =>
    setSettings((previous) => ({ ...previous, isOpen }));
  const handleSettingsCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    triggerRef.current?.focus();
  };

  return (
    <>
      <SettingsDialog
        open={settings.isOpen}
        initialSection={settings.section}
        onOpenChange={handleSettingsOpenChange}
        onCloseAutoFocus={handleSettingsCloseAutoFocus}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={triggerRef}
          aria-label="Account menu"
          disabled={user.isPending}
          className="flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none ring-1 ring-edge transition-shadow hover:ring-2 hover:ring-brand/40 focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none"
        >
          <ProfileAvatar size="sm" previewUrl={null} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 rounded-lg">
          <DropdownMenuLabel className="flex items-center gap-2 font-normal">
            <ProfileAvatar size="md" previewUrl={null} />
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
          <DropdownMenuItem
            className={ITEM_CLASS}
            onSelect={handleOpenShortcuts}
          >
            <Keyboard />
            Keyboard shortcuts
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={ITEM_CLASS}>
              <Palette className="size-3.5 text-muted-foreground" />
              Theme
              <span className="flex-1 pr-1 text-right text-2xs text-subtle">
                {currentThemeLabel}
              </span>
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
