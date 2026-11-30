import type { SceneClient } from "@/features/marketing/utils/mcp-scene";

const CLAUDE_RAYS = Array.from({ length: 12 }, (_, index) => index * 30);
const CODEX_PETALS = Array.from({ length: 6 }, (_, index) => index * 60);

function ClaudeMark() {
  return (
    <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      {CLAUDE_RAYS.map((angle, index) => (
        <line
          key={angle}
          x1="12"
          y1={index % 2 === 0 ? 2.5 : 4.5}
          x2="12"
          y2="9.5"
          transform={`rotate(${angle} 12 12)`}
        />
      ))}
    </g>
  );
}

function CodexMark() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.6">
      {CODEX_PETALS.map((angle) => (
        <rect
          key={angle}
          x="9"
          y="2.5"
          width="6"
          height="11"
          rx="3"
          transform={`rotate(${angle} 12 12)`}
        />
      ))}
    </g>
  );
}

function CursorMark() {
  return (
    <g
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      fill="none"
    >
      <path d="M12 2.5 20.5 7.25v9.5L12 21.5l-8.5-4.75v-9.5Z" />
      <path d="M12 12 20.5 7.25M12 12v9.5M12 12 3.5 7.25" />
      <path d="M12 12 20.5 7.25 12 2.5 3.5 7.25Z" fill="currentColor" />
    </g>
  );
}

interface AgentLogoProps {
  readonly client: SceneClient;
  readonly className?: string;
}

export function AgentLogo({ client, className }: AgentLogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {client === "claude-code" && <ClaudeMark />}
      {client === "codex" && <CodexMark />}
      {client === "cursor" && <CursorMark />}
    </svg>
  );
}
