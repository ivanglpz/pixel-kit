export const PUBLIC_PAGE_CACHE_CONTROL =
  "public, s-maxage=60, stale-while-revalidate=300";

export const PUBLIC_SHORT_CACHE_CONTROL =
  "public, s-maxage=30, stale-while-revalidate=30";

export const IMMUTABLE_CACHE_CONTROL =
  "public, max-age=31536000, s-maxage=31536000, immutable";

export const PUBLIC_MISSING_CACHE_CONTROL = "public, max-age=60, s-maxage=60";

export const PUBLIC_MISSING_PAGE_CACHE_CONTROL = "public, s-maxage=60";

export const CRAWLER_FILE_CACHE_CONTROL =
  "public, s-maxage=86400, stale-while-revalidate=604800";

export const OG_CARD_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

export const OG_REDIRECT_CACHE_CONTROL = "public, max-age=60, s-maxage=300";

export const PRIVATE_NO_STORE_CACHE_CONTROL = "private, no-store";
