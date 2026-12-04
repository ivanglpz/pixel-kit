export const AGENT_ERROR_CODES = [
  "invalid_input",
  "not_found",
  "forbidden",
  "unreadable",
  "too_large",
  "conflict",
  "rejected",
  "rate_limited",
  "internal",
] as const;
export type AgentErrorCode = (typeof AGENT_ERROR_CODES)[number];

export interface AgentErrorPayload {
  readonly code: AgentErrorCode;
  readonly message: string;
  readonly retryable: boolean;
  readonly reference: string | null;
}

const RETRYABLE_CODES: readonly AgentErrorCode[] = [
  "conflict",
  "rate_limited",
  "internal",
];

export const INTERNAL_ERROR_MESSAGE =
  "something went wrong on our side. Try again in a moment.";

export function toErrorPayload(
  code: AgentErrorCode,
  message: string,
  reference: string | null = null,
): AgentErrorPayload {
  return {
    code,
    message,
    retryable: RETRYABLE_CODES.includes(code),
    reference,
  };
}

export function errorText(payload: AgentErrorPayload): string {
  const reference =
    payload.reference === null ? "" : ` Reference: ${payload.reference}.`;
  return `${payload.code}: ${payload.message}${reference}`;
}

export function isAgentErrorCode(value: string): value is AgentErrorCode {
  return AGENT_ERROR_CODES.some((code) => code === value);
}
