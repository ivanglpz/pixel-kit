const HSTS_MAX_AGE_SECONDS = 63072000;

export const NON_EMBED_PATH_PATTERN = "(?!embed/|es/embed/).*";

interface HeaderEntry {
  key: string;
  value: string;
}

export interface SecurityHeaderRule {
  source: string;
  locale: false;
  headers: HeaderEntry[];
}

const BASE_HEADERS: HeaderEntry[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains`,
  },
];

const FRAME_DENY_HEADERS: HeaderEntry[] = [
  { key: "X-Frame-Options", value: "DENY" },
];

export function securityHeaderRules(): SecurityHeaderRule[] {
  return [
    { source: "/:path*", locale: false, headers: BASE_HEADERS },
    {
      source: `/:path(${NON_EMBED_PATH_PATTERN})`,
      locale: false,
      headers: FRAME_DENY_HEADERS,
    },
  ];
}
