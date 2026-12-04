import type { Route } from "next";
import Link from "next/link";

type TrustLinkProps = {
  readonly href: Route;
  readonly label: string;
};

export function TrustLink({ href, label }: TrustLinkProps) {
  return (
    <Link
      href={href}
      className="font-medium text-foreground underline underline-offset-4 outline-none hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {label}
    </Link>
  );
}
