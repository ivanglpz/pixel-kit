import { buttonVariants } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import type { ReactNode } from "react";

interface AppBarLinkProps {
  readonly href: Route;
  readonly label: string;
  readonly children: ReactNode;
}

function currentPath(asPath: string): string {
  return asPath.split(/[?#]/)[0] ?? asPath;
}

export function AppBarLink({ href, label, children }: AppBarLinkProps) {
  const router = useRouter();
  const isCurrent = currentPath(router.asPath) === href;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={href}
          aria-label={label}
          aria-current={isCurrent ? "page" : undefined}
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            "shrink-0 text-subtle hover:bg-field-hover hover:text-text focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-brand/60 dark:hover:bg-field-hover [&_svg:not([class*='size-'])]:size-4",
            isCurrent && "bg-field text-text",
          )}
        >
          {children}
        </Link>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
