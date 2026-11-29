import { Button } from "@/components/ui/button";
import { buildHomeHref } from "@/utils/organizationRoutes";
import { Building2 } from "lucide-react";
import Link from "next/link";

export function OrganizationNotFoundState() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-field">
        <Building2 aria-hidden="true" className="size-5 text-faint" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">Organization not found</p>
        <p className="text-xs text-subtle">
          It may have been deleted or you no longer have access.
        </p>
      </div>
      <Button asChild variant="outline" size="sm" className="text-xs">
        <Link href={buildHomeHref()}>Go to your projects</Link>
      </Button>
    </div>
  );
}
