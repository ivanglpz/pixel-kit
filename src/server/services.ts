import type { AnalyticsProviderId } from "@/analytics/types";
import { STORAGE_PROVIDER_IDS, type StorageProviderId } from "@/utils/assets";
import {
  OAUTH_PROVIDERS,
  oauthVariableNames,
  type OAuthProvider,
} from "@/utils/oauth";

export interface ServiceEnv {
  readonly [name: string]: string | undefined;
}

export type ResolutionReason =
  | "forced"
  | "detected"
  | "default"
  | "outside-production";

export type ServiceResolution<Adapters extends readonly string[]> =
  | {
      readonly kind: "ok";
      readonly adapters: Adapters;
      readonly reason: ResolutionReason;
      readonly evidence: readonly string[];
    }
  | { readonly kind: "invalid"; readonly message: string };

export const DATABASE_ADAPTER_IDS = ["sqlite", "mongo", "postgres"] as const;
export type DatabaseAdapterId = (typeof DATABASE_ADAPTER_IDS)[number];

export const AVAILABLE_DATABASE_ADAPTERS = ["mongo"] as const;
export type AvailableDatabaseAdapter =
  (typeof AVAILABLE_DATABASE_ADAPTERS)[number];

export const STORAGE_ADAPTER_IDS = [
  "local",
  "cloudinary",
  "s3",
  "vercel-blob",
] as const;
export type StorageAdapterId = (typeof STORAGE_ADAPTER_IDS)[number];

export const ANALYTICS_ADAPTER_IDS = [
  "posthog",
  "plausible",
  "umami",
  "ga4",
  "vercel",
] as const satisfies readonly AnalyticsProviderId[];

export const AVAILABLE_ANALYTICS_ADAPTERS = [
  "posthog",
  "ga4",
] as const satisfies readonly AnalyticsProviderId[];
export type AvailableAnalyticsAdapter =
  (typeof AVAILABLE_ANALYTICS_ADAPTERS)[number];

export interface ServicesResolution {
  readonly database: ServiceResolution<readonly [AvailableDatabaseAdapter]>;
  readonly storage: ServiceResolution<readonly [StorageProviderId]>;
  readonly analytics: ServiceResolution<readonly AvailableAnalyticsAdapter[]>;
  readonly auth: ServiceResolution<readonly OAuthProvider[]>;
}

export type ServicesReport =
  | { readonly kind: "ok"; readonly lines: readonly string[] }
  | { readonly kind: "invalid"; readonly messages: readonly string[] };

type GroupState =
  | { readonly kind: "absent" }
  | { readonly kind: "complete"; readonly variables: readonly string[] }
  | {
      readonly kind: "incomplete";
      readonly present: readonly string[];
      readonly missing: readonly string[];
    };

interface SingleServiceSpec<Id extends string, Available extends Id> {
  readonly service: string;
  readonly providerVariable: string;
  readonly ids: readonly Id[];
  readonly available: readonly Available[];
  readonly fallback: Id;
  readonly ephemeral: readonly Id[];
  readonly inspect: (env: ServiceEnv, id: Id) => GroupState;
  readonly requirement: (id: Id) => string;
  readonly setupHint: string;
}

const LOG_PREFIX = "[pixel-kit]";

const PRODUCTION = "production";

const NONE_ANALYTICS = "none";

const POSTGRES_URL_PATTERN = /^postgres(ql)?:\/\//i;

const DATABASE_GROUPS: Readonly<Record<DatabaseAdapterId, readonly string[]>> =
  {
    sqlite: [],
    mongo: ["MONGO_URI"],
    postgres: ["DATABASE_URL"],
  };

const STORAGE_GROUPS: Readonly<Record<StorageAdapterId, readonly string[]>> = {
  local: [],
  cloudinary: [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ],
  s3: ["S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"],
  "vercel-blob": ["BLOB_READ_WRITE_TOKEN"],
};

const ANALYTICS_GROUPS: Readonly<
  Record<AnalyticsProviderId, readonly string[]>
> = {
  posthog: ["NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"],
  plausible: ["NEXT_PUBLIC_PLAUSIBLE_DOMAIN"],
  umami: ["NEXT_PUBLIC_UMAMI_WEBSITE_ID", "NEXT_PUBLIC_UMAMI_HOST"],
  ga4: ["NEXT_PUBLIC_GOOGLE_ANALYTIS"],
  vercel: [],
};

const VERCEL_VARIABLE = "VERCEL";

const REASON_LABELS: Readonly<Record<ResolutionReason, string>> = {
  forced: "forced",
  detected: "detected",
  default: "default",
  "outside-production": "outside production",
};

const ANALYTICS_PROVIDER_VARIABLE = "NEXT_PUBLIC_ANALYTICS_PROVIDER";

const SESSION_SECRET_VARIABLE = "JWT_SECRET";

export const PUBLIC_ANALYTICS_ENV: ServiceEnv = {
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_ANALYTICS_PROVIDER: process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER,
  NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN:
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
  NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  NEXT_PUBLIC_PLAUSIBLE_DOMAIN: process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN,
  NEXT_PUBLIC_UMAMI_WEBSITE_ID: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  NEXT_PUBLIC_UMAMI_HOST: process.env.NEXT_PUBLIC_UMAMI_HOST,
  NEXT_PUBLIC_GOOGLE_ANALYTIS: process.env.NEXT_PUBLIC_GOOGLE_ANALYTIS,
};

export function readServiceEnv(): ServiceEnv {
  return process.env;
}

export function readEnvValue(env: ServiceEnv, name: string): string | null {
  const value = env[name]?.trim();
  return value ? value : null;
}

function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function inspectGroup(
  env: ServiceEnv,
  variables: readonly string[],
): GroupState {
  const present = variables.filter((name) => readEnvValue(env, name) !== null);
  if (present.length === 0) return { kind: "absent" };
  const missing = variables.filter((name) => !present.includes(name));
  return missing.length === 0
    ? { kind: "complete", variables }
    : { kind: "incomplete", present, missing };
}

function inspectDatabase(env: ServiceEnv, id: DatabaseAdapterId): GroupState {
  if (id !== "postgres") return inspectGroup(env, DATABASE_GROUPS[id]);
  const url = readEnvValue(env, "DATABASE_URL");
  return url !== null && POSTGRES_URL_PATTERN.test(url)
    ? { kind: "complete", variables: DATABASE_GROUPS.postgres }
    : { kind: "absent" };
}

function describeDatabaseRequirement(id: DatabaseAdapterId): string {
  return id === "postgres"
    ? "DATABASE_URL starting with postgres:// or postgresql://"
    : listNames(DATABASE_GROUPS[id]);
}

function invalid(message: string): {
  readonly kind: "invalid";
  readonly message: string;
} {
  return { kind: "invalid", message };
}

function describeIncomplete(
  service: string,
  id: string,
  state: Extract<GroupState, { kind: "incomplete" }>,
): string {
  return `${service}: the ${id} config is incomplete. ${listNames(state.present)} ${state.present.length === 1 ? "is" : "are"} set but ${listNames(state.missing)} ${state.missing.length === 1 ? "is" : "are"} missing. Set the missing variables, or remove the ones that are set.`;
}

function describeUnavailable(
  service: string,
  id: string,
  available: readonly string[],
): string {
  return `${service}: the ${id} adapter is not available in this version of pixel-kit. Available: ${available.join(", ")}.`;
}

function findIncomplete<Id extends string>(
  ids: readonly Id[],
  inspect: (id: Id) => GroupState,
): {
  readonly id: Id;
  readonly state: Extract<GroupState, { kind: "incomplete" }>;
} | null {
  return ids.reduce<{
    readonly id: Id;
    readonly state: Extract<GroupState, { kind: "incomplete" }>;
  } | null>((found, id) => {
    if (found !== null) return found;
    const state = inspect(id);
    return state.kind === "incomplete" ? { id, state } : null;
  }, null);
}

function resolveSingle<Id extends string, Available extends Id>(
  spec: SingleServiceSpec<Id, Available>,
  env: ServiceEnv,
): ServiceResolution<readonly [Available]> {
  const inspect = (id: Id) => spec.inspect(env, id);
  const incomplete = findIncomplete(spec.ids, inspect);
  if (incomplete !== null) {
    return invalid(
      describeIncomplete(spec.service, incomplete.id, incomplete.state),
    );
  }
  const isEphemeralOnVercel = (id: Id) =>
    spec.ephemeral.includes(id) && readEnvValue(env, VERCEL_VARIABLE) !== null;
  const rejectOnVercel = (id: Id) =>
    invalid(
      `${spec.service}: ${VERCEL_VARIABLE} is set and ${id} keeps its data on the instance disk, which Vercel throws away. Set ${spec.setupHint}.`,
    );
  const choose = (
    id: Id,
    reason: ResolutionReason,
    evidence: readonly string[],
  ): ServiceResolution<readonly [Available]> => {
    if (isEphemeralOnVercel(id)) return rejectOnVercel(id);
    const adapter = spec.available.find((candidate) => candidate === id);
    return adapter === undefined
      ? invalid(describeUnavailable(spec.service, id, spec.available))
      : { kind: "ok", adapters: [adapter], reason, evidence };
  };

  const forced = readEnvValue(env, spec.providerVariable);
  if (forced !== null) {
    const id = spec.ids.find((candidate) => candidate === forced);
    if (id === undefined) {
      return invalid(
        `${spec.service}: ${spec.providerVariable} is not one of: ${spec.ids.join(", ")}.`,
      );
    }
    const state = inspect(id);
    if (state.kind === "absent" && spec.requirement(id) !== "") {
      return invalid(
        `${spec.service}: ${spec.providerVariable}=${id} needs ${spec.requirement(id)}.`,
      );
    }
    return choose(id, "forced", [spec.providerVariable]);
  }

  const detected = spec.ids.flatMap((id) => {
    const state = inspect(id);
    return state.kind === "complete" && state.variables.length > 0
      ? [{ id, variables: state.variables }]
      : [];
  });
  if (detected.length > 1) {
    const variables = detected.flatMap((group) => group.variables);
    return invalid(
      `${spec.service}: ${listNames(variables)} configure ${listNames(detected.map((group) => group.id))} at the same time. Set ${spec.providerVariable} to the one pixel-kit should use.`,
    );
  }
  const [single] = detected;
  if (single !== undefined)
    return choose(single.id, "detected", single.variables);
  if (
    isEphemeralOnVercel(spec.fallback) ||
    spec.available.some((candidate) => candidate === spec.fallback)
  ) {
    return choose(spec.fallback, "default", []);
  }
  return invalid(
    `${spec.service}: nothing is configured. Set ${spec.setupHint}. The ${spec.fallback} default is not available in this version of pixel-kit.`,
  );
}

export function resolveDatabase(
  env: ServiceEnv,
): ServiceResolution<readonly [AvailableDatabaseAdapter]> {
  return resolveSingle(
    {
      service: "database",
      providerVariable: "DATABASE_PROVIDER",
      ids: DATABASE_ADAPTER_IDS,
      available: AVAILABLE_DATABASE_ADAPTERS,
      fallback: "sqlite",
      ephemeral: ["sqlite"],
      inspect: inspectDatabase,
      requirement: describeDatabaseRequirement,
      setupHint: "MONGO_URI",
    },
    env,
  );
}

export function resolveStorage(
  env: ServiceEnv,
): ServiceResolution<readonly [StorageProviderId]> {
  return resolveSingle(
    {
      service: "storage",
      providerVariable: "STORAGE_PROVIDER",
      ids: STORAGE_ADAPTER_IDS,
      available: STORAGE_PROVIDER_IDS,
      fallback: "local",
      ephemeral: ["local"],
      inspect: (current, id) => inspectGroup(current, STORAGE_GROUPS[id]),
      requirement: (id) => listNames(STORAGE_GROUPS[id]),
      setupHint: listNames(STORAGE_GROUPS.cloudinary),
    },
    env,
  );
}

function readForcedAnalytics(raw: string): readonly string[] {
  return [
    ...new Set(
      raw
        .split(",")
        .map((part) => part.trim())
        .filter((part) => part !== ""),
    ),
  ];
}

function toAvailableAnalytics(
  ids: readonly AnalyticsProviderId[],
): readonly AvailableAnalyticsAdapter[] | AnalyticsProviderId {
  const missing = ids.find(
    (id) => !AVAILABLE_ANALYTICS_ADAPTERS.some((candidate) => candidate === id),
  );
  if (missing !== undefined) return missing;
  return AVAILABLE_ANALYTICS_ADAPTERS.filter((candidate) =>
    ids.includes(candidate),
  );
}

function chooseAnalytics(
  ids: readonly AnalyticsProviderId[],
  reason: ResolutionReason,
  evidence: readonly string[],
): ServiceResolution<readonly AvailableAnalyticsAdapter[]> {
  const adapters = toAvailableAnalytics(ids);
  if (typeof adapters === "string") {
    return invalid(
      describeUnavailable("analytics", adapters, AVAILABLE_ANALYTICS_ADAPTERS),
    );
  }
  return { kind: "ok", adapters, reason, evidence };
}

function resolveForcedAnalytics(
  env: ServiceEnv,
  raw: string,
): ServiceResolution<readonly AvailableAnalyticsAdapter[]> {
  const values = readForcedAnalytics(raw);
  if (values.length === 1 && values[0] === NONE_ANALYTICS) {
    return {
      kind: "ok",
      adapters: [],
      reason: "forced",
      evidence: [ANALYTICS_PROVIDER_VARIABLE],
    };
  }
  const ids = values.flatMap((value) => {
    const id = ANALYTICS_ADAPTER_IDS.find((candidate) => candidate === value);
    return id === undefined ? [] : [id];
  });
  if (ids.length !== values.length) {
    return invalid(
      `analytics: ${ANALYTICS_PROVIDER_VARIABLE} is not ${NONE_ANALYTICS} or a comma-separated list of: ${ANALYTICS_ADAPTER_IDS.join(", ")}.`,
    );
  }
  const unconfigured = ids.find(
    (id) =>
      ANALYTICS_GROUPS[id].length > 0 &&
      inspectGroup(env, ANALYTICS_GROUPS[id]).kind === "absent",
  );
  if (unconfigured !== undefined) {
    return invalid(
      `analytics: ${ANALYTICS_PROVIDER_VARIABLE} includes ${unconfigured}, which needs ${listNames(ANALYTICS_GROUPS[unconfigured])}.`,
    );
  }
  return chooseAnalytics(ids, "forced", [ANALYTICS_PROVIDER_VARIABLE]);
}

function resolveConfiguredAnalytics(
  env: ServiceEnv,
): ServiceResolution<readonly AvailableAnalyticsAdapter[]> {
  const incomplete = findIncomplete(ANALYTICS_ADAPTER_IDS, (id) =>
    inspectGroup(env, ANALYTICS_GROUPS[id]),
  );
  if (incomplete !== null) {
    return invalid(
      describeIncomplete("analytics", incomplete.id, incomplete.state),
    );
  }
  const forced = readEnvValue(env, ANALYTICS_PROVIDER_VARIABLE);
  if (forced !== null) return resolveForcedAnalytics(env, forced);
  const detected = ANALYTICS_ADAPTER_IDS.filter(
    (id) =>
      ANALYTICS_GROUPS[id].length > 0 &&
      inspectGroup(env, ANALYTICS_GROUPS[id]).kind === "complete",
  );
  if (detected.length === 0) {
    return { kind: "ok", adapters: [], reason: "default", evidence: [] };
  }
  return chooseAnalytics(
    detected,
    "detected",
    detected.flatMap((id) => ANALYTICS_GROUPS[id]),
  );
}

export function resolveAnalytics(
  env: ServiceEnv,
): ServiceResolution<readonly AvailableAnalyticsAdapter[]> {
  const resolution = resolveConfiguredAnalytics(env);
  if (resolution.kind === "invalid") return resolution;
  if (readEnvValue(env, "NODE_ENV") === PRODUCTION) return resolution;
  return {
    kind: "ok",
    adapters: [],
    reason: "outside-production",
    evidence: [],
  };
}

export function activeAnalytics(
  resolution: ServiceResolution<readonly AvailableAnalyticsAdapter[]>,
): readonly AvailableAnalyticsAdapter[] {
  return resolution.kind === "ok" ? resolution.adapters : [];
}

export function resolveAuth(
  env: ServiceEnv,
): ServiceResolution<readonly OAuthProvider[]> {
  if (readEnvValue(env, SESSION_SECRET_VARIABLE) === null) {
    return invalid(
      `auth: ${SESSION_SECRET_VARIABLE} is missing. Set it to a long random string; it signs the session cookie.`,
    );
  }
  const incomplete = findIncomplete(OAUTH_PROVIDERS, (provider) =>
    inspectGroup(env, oauthVariableNames(provider)),
  );
  if (incomplete !== null) {
    return invalid(describeIncomplete("auth", incomplete.id, incomplete.state));
  }
  const enabled = OAUTH_PROVIDERS.filter(
    (provider) =>
      inspectGroup(env, oauthVariableNames(provider)).kind === "complete",
  );
  if (enabled.length === 0) {
    return invalid(
      `auth: no OAuth provider is configured. Set ${OAUTH_PROVIDERS.map((provider) => listNames(oauthVariableNames(provider))).join(", or ")}.`,
    );
  }
  return {
    kind: "ok",
    adapters: enabled,
    reason: "detected",
    evidence: enabled.flatMap(oauthVariableNames),
  };
}

export function resolveServices(env: ServiceEnv): ServicesResolution {
  return {
    database: resolveDatabase(env),
    storage: resolveStorage(env),
    analytics: resolveAnalytics(env),
    auth: resolveAuth(env),
  };
}

function formatEvidence(
  reason: ResolutionReason,
  evidence: readonly string[],
): string {
  const label = REASON_LABELS[reason];
  return evidence.length === 0 ? label : `${label} ${evidence.join(", ")}`;
}

function formatLine(
  service: string,
  resolution: Extract<ServiceResolution<readonly string[]>, { kind: "ok" }>,
): string {
  const adapters =
    resolution.adapters.length === 0 ? "none" : resolution.adapters.join(", ");
  return `${LOG_PREFIX} ${service}: ${adapters} (${formatEvidence(resolution.reason, resolution.evidence)})`;
}

export function describeServices(
  resolution: ServicesResolution,
): ServicesReport {
  const entries: readonly (readonly [
    string,
    ServiceResolution<readonly string[]>,
  ])[] = [
    ["database", resolution.database],
    ["storage", resolution.storage],
    ["analytics", resolution.analytics],
    ["auth", resolution.auth],
  ];
  const messages = entries.flatMap(([, service]) =>
    service.kind === "invalid" ? [service.message] : [],
  );
  if (messages.length > 0) return { kind: "invalid", messages };
  return {
    kind: "ok",
    lines: entries.flatMap(([name, service]) =>
      service.kind === "ok" ? [formatLine(name, service)] : [],
    ),
  };
}
