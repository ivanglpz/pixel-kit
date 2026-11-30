import { CONTACT_MAILTO } from "@/features/marketing/utils/legal";
import type { ReactNode } from "react";

export function ContactLink(chunks: ReactNode) {
  return (
    <a
      href={CONTACT_MAILTO}
      className="font-medium text-foreground underline underline-offset-4 outline-none hover:text-brand focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {chunks}
    </a>
  );
}
