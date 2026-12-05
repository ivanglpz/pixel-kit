import {
  ANALYTICS_PROVIDER_IDS,
  type AnalyticsProviderId,
} from "@/analytics/types";
import { STORAGE_PROVIDER_IDS, type StorageProviderId } from "@/domain/assets";
import {
  OAUTH_PROVIDERS,
  oauthVariableNames,
  type OAuthProvider,
} from "@/domain/oauth";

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

export const DATABASE_ADAPTER_IDS = ["mongo"] as const;
export type DatabaseAdapterId = (typeof DATABASE_ADAPTER_IDS)[number];

export interface ServicesResolution {
  readonly database: ServiceResolution<readonly [DatabaseAdapterId]>;
  readonly storage: ServiceResolution<readonly [StorageProviderId]>;
  readonly analytics: ServiceResolution<readonly AnalyticsProviderId[]>;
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

interface SingleServiceSpec<Id extends string> {
  readonly service: string;
  readonly providerVariable: string;
  readonly ids: readonly Id[];
  readonly groups: Readonly<Record<Id, readonly string[]>>;
}

const LOG_PREFIX = "[pixel-kit]";

const PRODUCTION = "production";

const NONE_ANALYTICS = "none";

const OWN_ADAPTER_HINT =
  "or write an adapter for your own provider (see SELF_HOSTING.md)";

const DATABASE_GROUPS: Readonly<Record<DatabaseAdapterId, readonly string[]>> =
  {
    mongo: ["MONGO_URI"],
  };

const STORAGE_GROUPS: Readonly<Record<StorageProviderId, readonly string[]>> = {
  cloudinary: [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ],
};

const ANALYTICS_GROUPS: Readonly<
  Record<AnalyticsProviderId, readonly string[]>
> = {
  posthog: ["NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"],
  ga4: ["NEXT_PUBLIC_GOOGLE_ANALYTIS"],
};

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
  NEXT_PUBLIC_GOOGLE_ANALYTIS: process.env.NEXT_PUBLIC_GOOGLE_ANALYTIS,
};

export function readServiceEnv(): ServiceEnv {
  return process.env;
}

export type MigrationMode = "startup" | "off";

const MIGRATION_OFF_VALUES: readonly string[] = ["false", "0", "off", "no"];

export function resolveMigrationMode(env: ServiceEnv): MigrationMode {
  const value = readEnvValue(env, "MIGRATE_ON_START");
  return value !== null && MIGRATION_OFF_VALUES.includes(value.toLowerCase())
    ? "off"
    : "startup";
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

function resolveForced<Id extends string>(
  spec: SingleServiceSpec<Id>,
  env: ServiceEnv,
  forced: string,
): ServiceResolution<readonly [Id]> {
  const id = spec.ids.find((candidate) => candidate === forced);
  if (id === undefined) {
    return invalid(
      `${spec.service}: ${spec.providerVariable} is not one of: ${spec.ids.join(", ")}.`,
    );
  }
  if (inspectGroup(env, spec.groups[id]).kind === "absent") {
    return invalid(
      `${spec.service}: ${spec.providerVariable}=${id} needs ${listNames(spec.groups[id])}.`,
    );
  }
  return {
    kind: "ok",
    adapters: [id],
    reason: "forced",
    evidence: [spec.providerVariable],
  };
}

function resolveDetected<Id extends string>(
  spec: SingleServiceSpec<Id>,
  env: ServiceEnv,
): ServiceResolution<readonly [Id]> {
  const detected = spec.ids.filter(
    (id) => inspectGroup(env, spec.groups[id]).kind === "complete",
  );
  if (detected.length > 1) {
    const variables = detected.flatMap((id) => spec.groups[id]);
    return invalid(
      `${spec.service}: ${listNames(variables)} configure ${listNames(detected)} at the same time. Set ${spec.providerVariable} to the one pixel-kit should use.`,
    );
  }
  const [single] = detected;
  if (single !== undefined) {
    return {
      kind: "ok",
      adapters: [single],
      reason: "detected",
      evidence: spec.groups[single],
    };
  }
  return invalid(
    `${spec.service}: nothing is configured. Set ${spec.ids.map((id) => listNames(spec.groups[id])).join(", or ")}, ${OWN_ADAPTER_HINT}.`,
  );
}

function resolveSingle<Id extends string>(
  spec: SingleServiceSpec<Id>,
  env: ServiceEnv,
): ServiceResolution<readonly [Id]> {
  const incomplete = findIncomplete(spec.ids, (id) =>
    inspectGroup(env, spec.groups[id]),
  );
  if (incomplete !== null) {
    return invalid(
      describeIncomplete(spec.service, incomplete.id, incomplete.state),
    );
  }
  const forced = readEnvValue(env, spec.providerVariable);
  return forced === null
    ? resolveDetected(spec, env)
    : resolveForced(spec, env, forced);
}

export function resolveDatabase(
  env: ServiceEnv,
): ServiceResolution<readonly [DatabaseAdapterId]> {
  return resolveSingle(
    {
      service: "database",
      providerVariable: "DATABASE_PROVIDER",
      ids: DATABASE_ADAPTER_IDS,
      groups: DATABASE_GROUPS,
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
      ids: STORAGE_PROVIDER_IDS,
      groups: STORAGE_GROUPS,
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

function resolveForcedAnalytics(
  env: ServiceEnv,
  raw: string,
): ServiceResolution<readonly AnalyticsProviderId[]> {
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
    const id = ANALYTICS_PROVIDER_IDS.find((candidate) => candidate === value);
    return id === undefined ? [] : [id];
  });
  if (ids.length !== values.length) {
    return invalid(
      `analytics: ${ANALYTICS_PROVIDER_VARIABLE} is not ${NONE_ANALYTICS} or a comma-separated list of: ${ANALYTICS_PROVIDER_IDS.join(", ")}.`,
    );
  }
  const unconfigured = ids.find(
    (id) => inspectGroup(env, ANALYTICS_GROUPS[id]).kind === "absent",
  );
  if (unconfigured !== undefined) {
    return invalid(
      `analytics: ${ANALYTICS_PROVIDER_VARIABLE} includes ${unconfigured}, which needs ${listNames(ANALYTICS_GROUPS[unconfigured])}.`,
    );
  }
  return {
    kind: "ok",
    adapters: ANALYTICS_PROVIDER_IDS.filter((id) => ids.includes(id)),
    reason: "forced",
    evidence: [ANALYTICS_PROVIDER_VARIABLE],
  };
}

function resolveConfiguredAnalytics(
  env: ServiceEnv,
): ServiceResolution<readonly AnalyticsProviderId[]> {
  const incomplete = findIncomplete(ANALYTICS_PROVIDER_IDS, (id) =>
    inspectGroup(env, ANALYTICS_GROUPS[id]),
  );
  if (incomplete !== null) {
    return invalid(
      describeIncomplete("analytics", incomplete.id, incomplete.state),
    );
  }
  const forced = readEnvValue(env, ANALYTICS_PROVIDER_VARIABLE);
  if (forced !== null) return resolveForcedAnalytics(env, forced);
  const detected = ANALYTICS_PROVIDER_IDS.filter(
    (id) => inspectGroup(env, ANALYTICS_GROUPS[id]).kind === "complete",
  );
  if (detected.length === 0) {
    return { kind: "ok", adapters: [], reason: "default", evidence: [] };
  }
  return {
    kind: "ok",
    adapters: detected,
    reason: "detected",
    evidence: detected.flatMap((id) => ANALYTICS_GROUPS[id]),
  };
}

export function resolveAnalytics(
  env: ServiceEnv,
): ServiceResolution<readonly AnalyticsProviderId[]> {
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
  resolution: ServiceResolution<readonly AnalyticsProviderId[]>,
): readonly AnalyticsProviderId[] {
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
