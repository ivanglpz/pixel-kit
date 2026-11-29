import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  buildConnectSnippets,
  CONNECT_CLIENTS,
  TOKEN_PLACEHOLDER,
} from "@/utils/accessTokens";
import { useState } from "react";
import { CopyField } from "./CopyField";

interface ConnectInstructionsProps {
  readonly token: string | null;
}

function readOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

export function ConnectInstructions({ token }: ConnectInstructionsProps) {
  const [origin] = useState(readOrigin);

  const snippets = buildConnectSnippets(origin, token ?? TOKEN_PLACEHOLDER);

  return (
    <Tabs defaultValue={CONNECT_CLIENTS[0]} className="gap-3">
      <TabsList aria-label="AI tool" className="px-0">
        {snippets.map((snippet) => (
          <TabsTrigger key={snippet.client} value={snippet.client}>
            {snippet.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {snippets.map((snippet) => (
        <TabsContent
          key={snippet.client}
          value={snippet.client}
          className="flex flex-col gap-2"
        >
          <p className="text-xs text-subtle">{snippet.instruction}</p>
          <CopyField
            id={`connect-${snippet.client}`}
            label={`${snippet.label} setup`}
            value={snippet.code}
            copyLabel={snippet.copyLabel}
            copiedMessage={snippet.copiedMessage}
            display="code"
            autoFocus={false}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
