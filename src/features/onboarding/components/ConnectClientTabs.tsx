import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  connectClientLabel,
  FEATURED_CONNECT_CLIENTS,
  MCP_GUIDE_PATH,
  toFeaturedConnectClient,
  type FeaturedConnectClient,
} from "@/domain/access-tokens";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

interface ConnectClientTabsProps {
  readonly client: FeaturedConnectClient;
  readonly onClientChange: (client: FeaturedConnectClient) => void;
  readonly children: ReactNode;
}

export function ConnectClientTabs({
  client,
  onClientChange,
  children,
}: ConnectClientTabsProps) {
  const t = useTranslations("onboarding.connect");
  const tSettings = useTranslations("settings.connect");

  const handleValueChange = (value: string) => {
    const next = toFeaturedConnectClient(value);
    if (next !== null) onClientChange(next);
  };

  return (
    <Tabs value={client} onValueChange={handleValueChange} className="gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList aria-label={tSettings("tool")}>
          {FEATURED_CONNECT_CLIENTS.map((item) => (
            <TabsTrigger key={item} value={item}>
              {connectClientLabel(item)}
            </TabsTrigger>
          ))}
        </TabsList>
        <Link
          href={MCP_GUIDE_PATH}
          className="inline-flex items-center gap-1 rounded-sm text-xs text-subtle outline-none transition-colors hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          {t("otherClient")}
          <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
      </div>
      <TabsContent value={client} className="flex flex-col gap-4">
        {children}
      </TabsContent>
    </Tabs>
  );
}
