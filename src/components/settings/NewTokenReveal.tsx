import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { CreatedAccessToken } from "@/utils/accessTokens";
import { TriangleAlert } from "lucide-react";
import { ConnectInstructions } from "./ConnectInstructions";
import { CopyField } from "./CopyField";

interface NewTokenRevealProps {
  readonly token: CreatedAccessToken;
  readonly onDone: () => void;
}

export function NewTokenReveal({ token, onDone }: NewTokenRevealProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-xs">
          <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          Copy this token now. You won&apos;t be able to see it again.
        </p>
        <CopyField
          id="new-access-token"
          label={`Access token ${token.name}`}
          value={token.token}
          copyLabel="Copy token"
          copiedMessage="Token copied"
          display="input"
          autoFocus
        />
      </div>
      <Separator />
      <ConnectInstructions token={token.token} />
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={onDone}
        >
          Done
        </Button>
      </div>
    </div>
  );
}
