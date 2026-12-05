import { track } from "@/analytics/client";
import { Button } from "@/components/ui/button";
import { mcpCtaHref } from "@/config/routes";
import type {
  McpLandingAgent,
  McpLandingCtaLocation,
} from "@/domain/mcp-landing";
import { useSessionState } from "@/hooks/useSessionState";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface McpLandingCtaProps {
  readonly location: McpLandingCtaLocation;
  readonly agent: McpLandingAgent;
  readonly label: string;
  readonly size: "default" | "lg";
}

export function McpLandingCta({
  location,
  agent,
  label,
  size,
}: McpLandingCtaProps) {
  const session = useSessionState();

  const handleClick = () => {
    track("mcp_landing_cta_clicked", {
      location,
      agent,
      signed_in: session === "signed-in",
    });
  };

  return (
    <Button asChild size={size} className="max-sm:w-full">
      <Link href={mcpCtaHref(session)} onClick={handleClick}>
        {label}
        <ArrowRight />
      </Link>
    </Button>
  );
}
