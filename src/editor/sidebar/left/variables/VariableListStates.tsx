import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";

const SKELETON_ROWS = ["a", "b", "c", "d", "e", "f"] as const;

export function VariablesLoading() {
  return (
    <div
      role="status"
      aria-label="Loading variables"
      className="flex flex-col gap-1 px-3 py-2"
    >
      {SKELETON_ROWS.map((row) => (
        <div
          key={row}
          className="h-7 animate-pulse rounded-md bg-field motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function VariablesLoadError({
  onRetry,
}: {
  readonly onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <p className="text-xs text-text">We couldn&apos;t load the variables.</p>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

interface VariablesEmptyProps {
  readonly organizationName: string | null;
  readonly canCreate: boolean;
  readonly onCreate: () => void;
}

export function VariablesEmpty({
  organizationName,
  canCreate,
  onCreate,
}: VariablesEmptyProps) {
  const owner =
    organizationName === null ? "your organization's" : `${organizationName}'s`;

  return (
    <div
      role="status"
      className="flex flex-col items-center gap-1 px-4 py-8 text-center"
    >
      <Palette aria-hidden="true" size={20} className="text-faint" />
      <p className="text-xs font-medium text-text">No variables yet</p>
      {canCreate ? (
        <>
          <p className="text-2xs text-subtle">
            Colors, numbers and text styles you create here are shared across{" "}
            {owner} projects.
          </p>
          <Button
            type="button"
            size="sm"
            className="mt-2 bg-brand text-xs text-on-brand hover:bg-brand/90"
            onClick={onCreate}
          >
            Create variable
          </Button>
        </>
      ) : (
        <p className="text-2xs text-subtle">
          Variables your team creates will show up here.
        </p>
      )}
    </div>
  );
}

interface VariablesNoResultsProps {
  readonly query: string;
  readonly onClear: () => void;
}

export function VariablesNoResults({
  query,
  onClear,
}: VariablesNoResultsProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 px-4 py-8 text-center"
    >
      <p className="text-xs break-words text-subtle">
        No variables match &quot;{query.trim()}&quot;.
      </p>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        Clear search
      </Button>
    </div>
  );
}
