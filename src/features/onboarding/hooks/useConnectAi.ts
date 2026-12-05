import { track } from "@/analytics/client";
import {
  defaultTokenName,
  type CreatedAccessToken,
  type FeaturedConnectClient,
} from "@/domain/access-tokens";
import { useCreateAccessToken, useTokenConnection } from "@/features/account";
import { useLocale } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { readConnectProjectId } from "@/config/routes";
import {
  browserPromptStorage,
  readGalleryPrompt,
} from "@/utils/gallery-prompt";
import { useRouter } from "next/router";
import { useRemixedProject } from "./useRemixedProject";
import { useSampleProject, type SampleProject } from "./useSampleProject";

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

export interface ConnectTarget {
  readonly sample: SampleProject | null;
  readonly isRemix: boolean;
  readonly galleryPrompt: string | null;
}

function useConnectTarget(): ConnectTarget {
  const router = useRouter();
  const remixed = useRemixedProject(readConnectProjectId(router.query));
  const sample = useSampleProject(readConnectProjectId(router.query) === null);
  const [storedPrompt] = useState(() =>
    readGalleryPrompt(browserPromptStorage()),
  );
  const projectId = readConnectProjectId(router.query);
  const galleryPrompt = projectId === null ? storedPrompt : null;
  const isRemix = remixed !== null;
  const hasGalleryPrompt = galleryPrompt !== null;

  const trackRemixReached = useEffectEvent(() =>
    track("remix_connect_reached"),
  );
  const trackGalleryPromptShown = useEffectEvent(() =>
    track("onboarding_gallery_prompt_shown"),
  );

  useEffect(() => {
    if (isRemix) trackRemixReached();
  }, [isRemix]);

  useEffect(() => {
    if (hasGalleryPrompt) trackGalleryPromptShown();
  }, [hasGalleryPrompt]);

  return { sample: remixed ?? sample, isRemix, galleryPrompt };
}

export function useConnectAi() {
  const [client, setClient] = useState<FeaturedConnectClient>("claude-code");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [origin] = useState(readOrigin);
  const token = useConnectToken(client);
  const target = useConnectTarget();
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
    target,
    handleSettingsOpenChange,
  };
}
