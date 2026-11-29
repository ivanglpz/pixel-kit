import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { InviteMemberErrorKind } from "@/hooks/useMemberMutations";
import { useInviteMember } from "@/hooks/useMemberMutations";
import type { AssignableRole } from "@/utils/organizationPermissions";
import { ROLE_LABELS } from "@/utils/organizationPermissions";
import { DEFAULT_INVITE_ROLE, validateInvitation } from "@/utils/invitations";
import { Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { RoleMenu } from "./RoleMenu";

const EMAIL_ERROR_ID = "invite-member-email-error";

interface InviteMemberDialogProps {
  readonly open: boolean;
  readonly organizationId: string;
  readonly onOpenChange: (open: boolean) => void;
}

function describeEmailError(
  errorKind: InviteMemberErrorKind | null,
  email: string,
): string | null {
  if (errorKind === "invalid-email") return "Enter a valid email address.";
  if (errorKind === "already-member") return `${email} is already a member.`;
  if (errorKind === "already-invited") {
    return `${email} already has a pending invitation.`;
  }
  return null;
}

function InviteMemberForm({
  organizationId,
  onClose,
}: {
  readonly organizationId: string;
  readonly onClose: () => void;
}) {
  const emailRef = useRef<HTMLInputElement>(null);

  const inviteMember = useInviteMember(organizationId);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AssignableRole>(DEFAULT_INVITE_ROLE);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [hasSent, setHasSent] = useState(false);

  const errorKind = isEmailInvalid ? "invalid-email" : inviteMember.errorKind;
  const emailError = describeEmailError(errorKind, submittedEmail);
  const canSubmit = email.trim() !== "" && !inviteMember.isPending;

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setIsEmailInvalid(false);
    inviteMember.reset();
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    const validation = validateInvitation({ email, role });
    if (validation.kind === "invalid") {
      setIsEmailInvalid(true);
      return;
    }
    setSubmittedEmail(validation.email);
    inviteMember.invite(
      { email: validation.email, role: validation.role },
      {
        onSuccess: () => {
          setEmail("");
          setHasSent(true);
          emailRef.current?.focus();
        },
      },
    );
  };

  return (
    <DialogContent className="max-w-sm gap-5 sm:max-w-sm">
      <DialogHeader>
        <DialogTitle>Invite members</DialogTitle>
        <DialogDescription>
          They&apos;ll see the invitation the next time they open pixel-kit.
        </DialogDescription>
      </DialogHeader>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="invite-member-email" className="text-xs">
            Email
          </Label>
          <Input
            ref={emailRef}
            id="invite-member-email"
            type="email"
            value={email}
            autoFocus
            autoComplete="off"
            placeholder="name@company.com"
            aria-invalid={emailError !== null}
            aria-describedby={emailError === null ? undefined : EMAIL_ERROR_ID}
            onChange={handleEmailChange}
          />
          {emailError !== null && (
            <p id={EMAIL_ERROR_ID} className="text-2xs text-destructive">
              {emailError}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-xs">Role</Label>
          <RoleMenu
            value={role}
            ariaLabel={`Role: ${ROLE_LABELS[role]}`}
            isPending={false}
            isFullWidth
            onValueChange={setRole}
          />
        </div>
        {errorKind === "failed" && (
          <Alert variant="destructive" className="py-2 text-xs">
            We couldn&apos;t send the invitation. Try again.
          </Alert>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={onClose}
          >
            {hasSent ? "Done" : "Cancel"}
          </Button>
          <Button
            type="submit"
            size="sm"
            className="bg-brand text-xs text-on-brand hover:bg-brand/90"
            disabled={!canSubmit}
          >
            {inviteMember.isPending && (
              <Loader2
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {inviteMember.isPending ? "Sending..." : "Send invite"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function InviteMemberDialog({
  open,
  organizationId,
  onOpenChange,
}: InviteMemberDialogProps) {
  const handleClose = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <InviteMemberForm
          organizationId={organizationId}
          onClose={handleClose}
        />
      )}
    </Dialog>
  );
}
