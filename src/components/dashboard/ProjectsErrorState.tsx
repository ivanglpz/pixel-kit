import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function ProjectsErrorState({
  onRetry,
}: {
  readonly onRetry: () => void;
}) {
  return (
    <Alert
      variant="destructive"
      className="flex max-w-md items-center justify-between gap-3"
    >
      <span>We couldn&apos;t load your projects.</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs text-text"
        onClick={onRetry}
      >
        Try again
      </Button>
    </Alert>
  );
}
