import { cn } from "@/lib/utils";
import { PASSWORD_RULES_ERROR, scorePassword } from "@/utils/account";

interface PasswordStrengthProps {
  readonly password: string;
  readonly showRules: boolean;
}

const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"] as const;
const STRENGTH_SEGMENTS = [1, 2, 3, 4] as const;
const WEAK_SCORE = 1;

export function PasswordStrength({
  password,
  showRules,
}: PasswordStrengthProps) {
  const score = scorePassword(password);
  const label = STRENGTH_LABELS[score];

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <div
          aria-hidden="true"
          className={cn(
            "flex flex-1 items-center gap-1",
            label === "" && "hidden",
          )}
        >
          {STRENGTH_SEGMENTS.map((segment) => (
            <span
              key={segment}
              className={cn(
                "h-1 flex-1 rounded-full bg-muted transition-colors motion-reduce:transition-none",
                segment <= score &&
                  (score === WEAK_SCORE ? "bg-destructive" : "bg-brand"),
              )}
            />
          ))}
        </div>
        <span role="status" className="w-12 text-right text-xs font-medium">
          {label}
        </span>
      </div>
      {showRules && (
        <p className="text-xs text-muted-foreground">{PASSWORD_RULES_ERROR}</p>
      )}
    </div>
  );
}
