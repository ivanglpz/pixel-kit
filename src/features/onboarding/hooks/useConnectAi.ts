import { track } from "@/analytics/client";
import {
  defaultTokenName,
  type CreatedAccessToken,
  type FeaturedConnectClient,
} from "@/domain/access-tokens";
import { useCreateAccessToken, useTokenConnection } from "@/features/account";
import { useLocale } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useSampleProject } from "./useSampleProject";

export interface CreatedConnection {
  readonly token: CreatedAccessToken;
  readonly startedAt: number;
}

export function readOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

function useConnectToken(client: FeaturedConnectClient) {
  const locale = useLocale();
  const createToken = useCreateAccessToken("connect");
  const [connection, setConnection] = useState<CreatedConnection | null>(null);
  const hasStarted = useRef(false);

  const status = useTokenConnection(
    connection === null
      ? null
      : { tokenId: connection.token.id, startedAt: connection.startedAt },
  );

  const handleCreate = () => {
    createToken.create(defaultTokenName(client, new Date(), locale), {
      onSuccess: (token) => {
        createToken.reset();
        setConnection({ token, startedAt: Date.now() });
      },
    });
  };

  const start = useEffectEvent(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    track("onboarding_connect_viewed");
    handleCreate();
  });

  useEffect(() => {
    start();
  }, []);

  return { createToken, connection, status, handleCreate };
}

export function useConnectAi() {
  const [client, setClient] = useState<FeaturedConnectClient>("claude-code");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [origin] = useState(readOrigin);
  const token = useConnectToken(client);
  const sample = useSampleProject();
  const isConnected = token.status.kind === "connected";

  const handleClientChange = (next: FeaturedConnectClient) => {
    track("onboarding_client_selected", { client: next });
    setClient(next);
  };

  const handleSettingsOpenChange = (isOpen: boolean) => {
    setIsSettingsOpen(isOpen);
    if (!isOpen) token.createToken.reset();
  };

  const trackConnected = useEffectEvent(() =>
    track("onboarding_connected", { client }),
  );

  useEffect(() => {
    if (isConnected) trackConnected();
  }, [isConnected]);

  return {
    client,
    handleClientChange,
    isSettingsOpen,
    setIsSettingsOpen,
    origin,
    token,
    sample,
    handleSettingsOpenChange,
  };
}
