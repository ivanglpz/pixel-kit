export const LEGACY_DOCS_REDIRECTS = [
  { source: "/docs", destination: "/tutorials", permanent: true },
  { source: "/docs/clips", destination: "/tutorials", permanent: true },
  { source: "/docs/editor", destination: "/tutorials", permanent: true },
  { source: "/docs/:slug", destination: "/tutorials/:slug", permanent: true },
] as const;
