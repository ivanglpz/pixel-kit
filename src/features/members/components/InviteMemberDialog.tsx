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
import { useInviteMember } from "@/features/members/hooks/useMemberMutations";
import type { AssignableRole } from "@/domain/organization-permissions";
import { DEFAULT_INVITE_ROLE, validateInvitation } from "@/domain/invitations";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { RoleMenu } from "./RoleMenu";
import { useTranslations } from "next-intl";

const EMAIL_ERROR_ID = "invite-member-email-error";

interface InviteMemberDialogProps {
  readonly open: boolean;
  readonly organizationId: string;
  readonly onOpenChange: (open: boolean) => void;
}

function useInviteDraft(onChange: () => void) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AssignableRole>(DEFAULT_INVITE_ROLE);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [hasSent, setHasSent] = useState(false);
  const [focusKey, setFocusKey] = useState(0);

  const handleEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setIsEmailInvalid(false);
    onChange();
  };

  const handleSent = () => {
    setEmail("");
    setHasSent(true);
    setFocusKey((key) => key + 1);
  };

  return {
    email,
    role,
    setRole,
    submittedEmail,
    setSubmittedEmail,
    isEmailInvalid,
    setIsEmailInvalid,
    hasSent,
    focusKey,
    handleEmailChange,
    handleSent,
  };
}

function useInviteForm(organizationId: string) {
  const inviteMember = useInviteMember(organizationId);
  const draft = useInviteDraft(inviteMember.reset);

  const errorKind = draft.isEmailInvalid
    ? "invalid-email"
    : inviteMember.errorKind;
  const canSubmit = draft.email.trim() !== "" && !inviteMember.isPending;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    const validation = validateInvitation({
      email: draft.email,
      role: draft.role,
    });
    if (validation.kind === "invalid") {
      draft.setIsEmailInvalid(true);
      return;
    }
    draft.setSubmittedEmail(validation.email);
    inviteMember.invite(
      { email: validation.email, role: validation.role },
      { onSuccess: draft.handleSent },
    );
  };

  return {
    draft,
    errorKind,
    canSubmit,
    isPending: inviteMember.isPending,
    handleSubmit,
  };
}

type InviteErrorKind = ReturnType<typeof useInviteForm>["errorKind"];

interface InviteEmailFieldProps {
  readonly email: string;
  readonly focusKey: number;
  readonly error: string | null;
  readonly onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function InviteEmailField({
  email,
  focusKey,
  error,
  onChange,
}: InviteEmailFieldProps) {
  const t = useTranslations("members.invite");
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="invite-member-email" className="text-xs">
        {t("email")}
      </Label>
      <Input
        key={focusKey}
        id="invite-member-email"
        type="email"
        value={email}
        autoFocus
        autoComplete="off"
        placeholder={t("emailPlaceholder")}
        aria-invalid={error !== null}
        aria-describedby={error === null ? undefined : EMAIL_ERROR_ID}
        onChange={onChange}
      />
      {error !== null && (
        <p id={EMAIL_ERROR_ID} className="text-2xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface InviteRoleFieldProps {
  readonly role: AssignableRole;
  readonly onChange: (role: AssignableRole) => void;
}

function InviteRoleField({ role, onChange }: InviteRoleFieldProps) {
  const t = useTranslations("members.invite");
  const tRoles = useTranslations("members.roles");
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs">{t("role")}</Label>
      <RoleMenu
        value={role}
        ariaLabel={t("roleLabel", { role: tRoles(role) })}
        isPending={false}
        isFullWidth
        onValueChange={onChange}
      />
    </div>
  );
}

interface InviteFormFieldsProps {
  readonly email: string;
  readonly role: AssignableRole;
  readonly submittedEmail: string;
  readonly focusKey: number;
  readonly errorKind: InviteErrorKind;
  readonly onEmailChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  readonly onRoleChange: (role: AssignableRole) => void;
}

function InviteFormFields({
  email,
  role,
  submittedEmail,
  focusKey,
  errorKind,
  onEmailChange,
  onRoleChange,
}: InviteFormFieldsProps) {
  const t = useTranslations("members.invite");
  const emailError =
    errorKind === null || errorKind === "failed"
      ? null
      : t(`emailErrors.${errorKind}`, { email: submittedEmail });

  return (
    <>
      <InviteEmailField
        email={email}
        focusKey={focusKey}
        error={emailError}
        onChange={onEmailChange}
      />
      <InviteRoleField role={role} onChange={onRoleChange} />
      {errorKind === "failed" && (
        <Alert variant="destructive" className="py-2 text-xs">
          {t("sendError")}
        </Alert>
      )}
    </>
  );
}

interface InviteFooterProps {
  readonly hasSent: boolean;
  readonly isPending: boolean;
  readonly canSubmit: boolean;
  readonly onClose: () => void;
}

function InviteFooter({
  hasSent,
  isPending,
  canSubmit,
  onClose,
}: InviteFooterProps) {
  const t = useTranslations("members.invite");
  return (
    <DialogFooter>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        onClick={onClose}
      >
        {hasSent ? t("done") : t("cancel")}
      </Button>
      <Button
        type="submit"
        size="sm"
        className="bg-brand text-xs text-on-brand hover:bg-brand/90"
        disabled={!canSubmit}
      >
        {isPending && (
          <Loader2
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        )}
        {isPending ? t("sending") : t("submit")}
      </Button>
    </DialogFooter>
  );
}

function InviteMemberForm({
  organizationId,
  onClose,
}: {
  readonly organizationId: string;
  readonly onClose: () => void;
}) {
  const t = useTranslations("members.invite");
  const form = useInviteForm(organizationId);

  return (
    <DialogContent className="max-w-sm gap-5 sm:max-w-sm">
      <DialogHeader>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>
      <form
        noValidate
        onSubmit={form.handleSubmit}
        className="flex flex-col gap-5"
      >
        <InviteFormFields
          email={form.draft.email}
          role={form.draft.role}
          submittedEmail={form.draft.submittedEmail}
          focusKey={form.draft.focusKey}
          errorKind={form.errorKind}
          onEmailChange={form.draft.handleEmailChange}
          onRoleChange={form.draft.setRole}
        />
        <InviteFooter
          hasSent={form.draft.hasSent}
          isPending={form.isPending}
          canSubmit={form.canSubmit}
          onClose={onClose}
        />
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
