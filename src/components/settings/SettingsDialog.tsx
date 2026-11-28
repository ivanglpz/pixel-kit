import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";
import {
  Keyboard,
  Palette,
  Shield,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { AppearanceSettings } from "./AppearanceSettings";
import { ProfileSettings } from "./ProfileSettings";
import { SecuritySettings } from "./SecuritySettings";
import { ShortcutsSettings } from "./ShortcutsSettings";

export type SettingsSectionId =
  | "profile"
  | "security"
  | "appearance"
  | "shortcuts";

type PendingAction =
  | { readonly kind: "close" }
  | { readonly kind: "section"; readonly section: SettingsSectionId };

interface SectionItem {
  readonly id: SettingsSectionId;
  readonly label: string;
  readonly icon: LucideIcon;
}

interface SectionGroup {
  readonly label: string;
  readonly items: readonly SectionItem[];
}

const SECTION_GROUPS: readonly SectionGroup[] = [
  {
    label: "Account",
    items: [
      { id: "profile", label: "Profile", icon: User },
      { id: "security", label: "Security", icon: Shield },
    ],
  },
  {
    label: "Preferences",
    items: [
      { id: "appearance", label: "Appearance", icon: Palette },
      { id: "shortcuts", label: "Shortcuts", icon: Keyboard },
    ],
  },
];

interface SettingsDialogProps {
  readonly open: boolean;
  readonly initialSection: SettingsSectionId;
  readonly onOpenChange: (open: boolean) => void;
  readonly onCloseAutoFocus: (event: Event) => void;
}

type SettingsContentProps = Omit<SettingsDialogProps, "open">;

function SettingsSectionView({
  section,
  onProfileDirtyChange,
}: {
  readonly section: SettingsSectionId;
  readonly onProfileDirtyChange: (isDirty: boolean) => void;
}) {
  if (section === "profile") {
    return <ProfileSettings onDirtyChange={onProfileDirtyChange} />;
  }
  if (section === "security") return <SecuritySettings />;
  if (section === "appearance") return <AppearanceSettings />;
  return <ShortcutsSettings />;
}

function SettingsContent({
  initialSection,
  onOpenChange,
  onCloseAutoFocus,
}: SettingsContentProps) {
  const activeNavRef = useRef<HTMLButtonElement>(null);

  const [section, setSection] = useState(initialSection);
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const handleSelectSection = (nextSection: SettingsSectionId) => {
    if (nextSection === section) return;
    if (isProfileDirty) {
      setPendingAction({ kind: "section", section: nextSection });
      return;
    }
    setSection(nextSection);
  };

  const handleRequestClose = () => {
    if (isProfileDirty) {
      setPendingAction({ kind: "close" });
      return;
    }
    onOpenChange(false);
  };

  const handleDiscardDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setPendingAction(null);
  };

  const handleDiscard = () => {
    setIsProfileDirty(false);
    setPendingAction(null);
    if (pendingAction?.kind === "section") setSection(pendingAction.section);
    if (pendingAction?.kind === "close") onOpenChange(false);
  };

  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    activeNavRef.current?.focus();
  };

  const handleEscapeKeyDown = (event: KeyboardEvent) => {
    if (!isProfileDirty) return;
    event.preventDefault();
    handleRequestClose();
  };

  const handlePointerDownOutside = (event: Event) => {
    if (!isProfileDirty) return;
    event.preventDefault();
    handleRequestClose();
  };

  return (
    <>
      <DialogContent
        onOpenAutoFocus={handleOpenAutoFocus}
        onCloseAutoFocus={onCloseAutoFocus}
        onEscapeKeyDown={handleEscapeKeyDown}
        onPointerDownOutside={handlePointerDownOutside}
        className="h-[min(620px,calc(100vh-4rem))] w-[calc(100vw-2rem)] max-w-[820px] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:grid-cols-[208px_minmax(0,1fr)] sm:grid-rows-1"
      >
        <nav
          aria-label="Settings sections"
          className="flex flex-col gap-3 border-b border-edge bg-bg/50 p-3 sm:border-r sm:border-b-0"
        >
          <div className="px-2 pt-1">
            <DialogTitle className="text-sm">Settings</DialogTitle>
            <DialogDescription className="sr-only">
              Manage your account and preferences.
            </DialogDescription>
          </div>
          <div className="flex gap-3 overflow-x-auto sm:flex-col sm:overflow-visible">
            {SECTION_GROUPS.map((group) => (
              <div key={group.label} className="flex gap-1 sm:flex-col">
                <p className="hidden px-2 pb-1 text-2xs font-medium tracking-wide text-faint uppercase sm:block">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const isActive = item.id === section;
                  return (
                    <Button
                      key={item.id}
                      ref={isActive ? activeNavRef : undefined}
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => handleSelectSection(item.id)}
                      className={cn(
                        "justify-start gap-2 text-xs focus-visible:ring-2 focus-visible:ring-brand/60",
                        isActive && "bg-selected text-text hover:bg-selected",
                      )}
                    >
                      <item.icon aria-hidden="true" className="size-3.5" />
                      {item.label}
                    </Button>
                  );
                })}
              </div>
            ))}
          </div>
        </nav>
        <div className="relative flex min-h-0 flex-col">
          <SettingsSectionView
            key={section}
            section={section}
            onProfileDirtyChange={setIsProfileDirty}
          />
          <IconButton
            aria-label="Close settings"
            className="absolute top-3 right-3"
            onClick={handleRequestClose}
          >
            <X aria-hidden="true" />
          </IconButton>
        </div>
      </DialogContent>
      <AlertDialog
        open={pendingAction !== null}
        onOpenChange={handleDiscardDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes in your profile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDiscard}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function SettingsDialog({
  open,
  initialSection,
  onOpenChange,
  onCloseAutoFocus,
}: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <SettingsContent
          initialSection={initialSection}
          onOpenChange={onOpenChange}
          onCloseAutoFocus={onCloseAutoFocus}
        />
      )}
    </Dialog>
  );
}
