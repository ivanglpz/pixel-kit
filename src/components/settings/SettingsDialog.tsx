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
  KeyRound,
  Keyboard,
  Palette,
  Shield,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { AccessTokensSettings } from "./AccessTokensSettings";
import { AppearanceSettings } from "./AppearanceSettings";
import { ProfileSettings } from "./ProfileSettings";
import { SecuritySettings } from "./SecuritySettings";
import { ShortcutsSettings } from "./ShortcutsSettings";

export type SettingsSectionId =
  | "profile"
  | "security"
  | "appearance"
  | "shortcuts"
  | "tokens";

type LeaveBlocker = "profile" | "token";

type PendingAction =
  | { readonly kind: "close"; readonly blocker: LeaveBlocker }
  | {
      readonly kind: "section";
      readonly section: SettingsSectionId;
      readonly blocker: LeaveBlocker;
    };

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
  {
    label: "Integrations",
    items: [{ id: "tokens", label: "Access tokens", icon: KeyRound }],
  },
];

const LEAVE_CONFIRMATIONS: Readonly<
  Record<
    LeaveBlocker,
    {
      readonly title: string;
      readonly description: string;
      readonly cancelLabel: string;
      readonly confirmLabel: string;
    }
  >
> = {
  profile: {
    title: "Discard changes?",
    description: "You have unsaved changes in your profile.",
    cancelLabel: "Keep editing",
    confirmLabel: "Discard",
  },
  token: {
    title: "Close without copying?",
    description: "You won't be able to see this token again.",
    cancelLabel: "Cancel",
    confirmLabel: "Close",
  },
};

function resolveLeaveBlocker(
  isProfileDirty: boolean,
  isTokenRevealed: boolean,
): LeaveBlocker | null {
  if (isProfileDirty) return "profile";
  if (isTokenRevealed) return "token";
  return null;
}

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
  onTokenRevealChange,
}: {
  readonly section: SettingsSectionId;
  readonly onProfileDirtyChange: (isDirty: boolean) => void;
  readonly onTokenRevealChange: (isRevealed: boolean) => void;
}) {
  if (section === "profile") {
    return <ProfileSettings onDirtyChange={onProfileDirtyChange} />;
  }
  if (section === "security") return <SecuritySettings />;
  if (section === "appearance") return <AppearanceSettings />;
  if (section === "tokens") {
    return <AccessTokensSettings onRevealChange={onTokenRevealChange} />;
  }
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
  const [isTokenRevealed, setIsTokenRevealed] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const leaveBlocker = resolveLeaveBlocker(isProfileDirty, isTokenRevealed);
  const confirmation =
    pendingAction === null ? null : LEAVE_CONFIRMATIONS[pendingAction.blocker];

  const handleSelectSection = (nextSection: SettingsSectionId) => {
    if (nextSection === section) return;
    if (leaveBlocker !== null) {
      setPendingAction({
        kind: "section",
        section: nextSection,
        blocker: leaveBlocker,
      });
      return;
    }
    setSection(nextSection);
  };

  const handleRequestClose = () => {
    if (leaveBlocker !== null) {
      setPendingAction({ kind: "close", blocker: leaveBlocker });
      return;
    }
    onOpenChange(false);
  };

  const handleDiscardDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setPendingAction(null);
  };

  const handleDiscard = () => {
    setIsProfileDirty(false);
    setIsTokenRevealed(false);
    setPendingAction(null);
    if (pendingAction?.kind === "section") setSection(pendingAction.section);
    if (pendingAction?.kind === "close") onOpenChange(false);
  };

  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    activeNavRef.current?.focus();
  };

  const handleEscapeKeyDown = (event: KeyboardEvent) => {
    if (leaveBlocker === null) return;
    event.preventDefault();
    handleRequestClose();
  };

  const handlePointerDownOutside = (event: Event) => {
    if (leaveBlocker === null) return;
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
            onTokenRevealChange={setIsTokenRevealed}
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
        {confirmation !== null && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmation.title}</AlertDialogTitle>
              <AlertDialogDescription>
                {confirmation.description}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{confirmation.cancelLabel}</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDiscard}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {confirmation.confirmLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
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
