import { describe, expect, it } from "vitest";
import {
  describeServices,
  resolveAnalytics,
  resolveAuth,
  resolveDatabase,
  resolveServices,
  resolveStorage,
  type ServiceEnv,
  type ServiceResolution,
} from "./services";

const PRODUCTION_ENV: ServiceEnv = {
  NODE_ENV: "production",
  MONGO_URI: "mongodb+srv://cluster.example/pixel-kit",
  CLOUDINARY_CLOUD_NAME: "value-cloud-name",
  CLOUDINARY_API_KEY: "value-api-key",
  CLOUDINARY_API_SECRET: "value-api-secret",
  NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: "value-posthog-token",
  NEXT_PUBLIC_POSTHOG_HOST: "https://us.i.posthog.com",
  NEXT_PUBLIC_GOOGLE_ANALYTIS: "value-ga-id",
  GOOGLE_CLIENT_ID: "value-google-id",
  GOOGLE_CLIENT_SECRET: "value-google-secret",
  GITHUB_CLIENT_ID: "value-github-id",
  GITHUB_CLIENT_SECRET: "value-github-secret",
  JWT_SECRET: "value-jwt-secret",
};

const SECRET_MARKER = "value-";

const INVALID_ENVS: readonly ServiceEnv[] = [
  { DATABASE_PROVIDER: "value-unknown-database" },
  { DATABASE_PROVIDER: "mongo" },
  { DATABASE_PROVIDER: "sqlite", VERCEL: "1" },
  { MONGO_URI: "value-mongo-uri", DATABASE_URL: "postgres://value-postgres" },
  { STORAGE_PROVIDER: "value-unknown-storage" },
  { STORAGE_PROVIDER: "s3", S3_BUCKET: "value-bucket" },
  {
    CLOUDINARY_CLOUD_NAME: "value-cloud-name",
    CLOUDINARY_API_KEY: "value-api-key",
  },
  {
    CLOUDINARY_CLOUD_NAME: "value-cloud-name",
    CLOUDINARY_API_KEY: "value-api-key",
    CLOUDINARY_API_SECRET: "value-api-secret",
    BLOB_READ_WRITE_TOKEN: "value-blob-token",
  },
  { VERCEL: "value-vercel" },
  {
    NODE_ENV: "production",
    NEXT_PUBLIC_ANALYTICS_PROVIDER: "value-unknown-analytics",
  },
  { NODE_ENV: "production", NEXT_PUBLIC_UMAMI_WEBSITE_ID: "value-umami-id" },
  { NODE_ENV: "production", NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "value-domain" },
  { JWT_SECRET: "value-jwt-secret", GITHUB_CLIENT_ID: "value-github-id" },
  { GOOGLE_CLIENT_ID: "value-google-id" },
];

function invalidMessage(
  resolution: ServiceResolution<readonly string[]>,
): string {
  expect(resolution.kind).toBe("invalid");
  return resolution.kind === "invalid" ? resolution.message : "";
}

describe("resolveServices", () => {
  it("resolves the production variables to mongo, cloudinary, posthog with ga4 and both OAuth providers", () => {
    expect(resolveServices(PRODUCTION_ENV)).toEqual({
      database: {
        kind: "ok",
        adapters: ["mongo"],
        reason: "detected",
        evidence: ["MONGO_URI"],
      },
      storage: {
        kind: "ok",
        adapters: ["cloudinary"],
        reason: "detected",
        evidence: [
          "CLOUDINARY_CLOUD_NAME",
          "CLOUDINARY_API_KEY",
          "CLOUDINARY_API_SECRET",
        ],
      },
      analytics: {
        kind: "ok",
        adapters: ["posthog", "ga4"],
        reason: "detected",
        evidence: [
          "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN",
          "NEXT_PUBLIC_GOOGLE_ANALYTIS",
        ],
      },
      auth: {
        kind: "ok",
        adapters: ["google", "github"],
        reason: "detected",
        evidence: [
          "GOOGLE_CLIENT_ID",
          "GOOGLE_CLIENT_SECRET",
          "GITHUB_CLIENT_ID",
          "GITHUB_CLIENT_SECRET",
        ],
      },
    });
  });

  it("logs one line per service with variable names and never their values", () => {
    const report = describeServices(resolveServices(PRODUCTION_ENV));
    expect(report).toEqual({
      kind: "ok",
      lines: [
        "[pixel-kit] database: mongo (detected MONGO_URI)",
        "[pixel-kit] storage: cloudinary (detected CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)",
        "[pixel-kit] analytics: posthog, ga4 (detected NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN, NEXT_PUBLIC_GOOGLE_ANALYTIS)",
        "[pixel-kit] auth: google, github (detected GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET)",
      ],
    });
    const printed = JSON.stringify(report);
    Object.entries(PRODUCTION_ENV)
      .filter(([name]) => name !== "NODE_ENV")
      .forEach(([, value]) => expect(printed).not.toContain(value));
  });

  it("collects every invalid service when nothing is configured", () => {
    const report = describeServices(resolveServices({}));
    expect(report.kind).toBe("invalid");
    expect(report.kind === "invalid" ? report.messages : []).toHaveLength(3);
  });

  it.each(INVALID_ENVS)(
    "never repeats a free-form variable value in an invalid message (%#)",
    (env) => {
      const report = describeServices(resolveServices(env));
      expect(report.kind).toBe("invalid");
      const messages = report.kind === "invalid" ? report.messages : [];
      Object.values(env)
        .filter((value) => value?.includes(SECRET_MARKER) === true)
        .forEach((value) =>
          messages.forEach((message) =>
            expect(message).not.toContain(String(value)),
          ),
        );
    },
  );
});

describe("resolveDatabase", () => {
  it("fails without MONGO_URI because the sqlite default is not available yet", () => {
    expect(invalidMessage(resolveDatabase({}))).toContain("MONGO_URI");
  });

  it("fails when MONGO_URI and a postgres DATABASE_URL are both set without forcing", () => {
    const message = invalidMessage(
      resolveDatabase({
        MONGO_URI: "mongodb://db",
        DATABASE_URL: "postgres://db",
      }),
    );
    expect(message).toContain("DATABASE_PROVIDER");
  });

  it("ignores a DATABASE_URL that is not postgres", () => {
    expect(
      resolveDatabase({
        MONGO_URI: "mongodb://db",
        DATABASE_URL: "mysql://db",
      }),
    ).toMatchObject({ kind: "ok", adapters: ["mongo"], reason: "detected" });
  });

  it("lets DATABASE_PROVIDER pick mongo when both are set", () => {
    expect(
      resolveDatabase({
        DATABASE_PROVIDER: "mongo",
        MONGO_URI: "mongodb://db",
        DATABASE_URL: "postgres://db",
      }),
    ).toEqual({
      kind: "ok",
      adapters: ["mongo"],
      reason: "forced",
      evidence: ["DATABASE_PROVIDER"],
    });
  });

  it("fails when forcing an unknown database", () => {
    expect(
      invalidMessage(resolveDatabase({ DATABASE_PROVIDER: "mysql" })),
    ).toContain("DATABASE_PROVIDER is not one of");
  });

  it("fails when forcing mongo without MONGO_URI", () => {
    expect(
      invalidMessage(resolveDatabase({ DATABASE_PROVIDER: "mongo" })),
    ).toContain("needs MONGO_URI");
  });

  it.each(["sqlite", "postgres"])(
    "fails when forcing %s, which is not available yet",
    (id) => {
      expect(
        invalidMessage(
          resolveDatabase({
            DATABASE_PROVIDER: id,
            DATABASE_URL: "postgres://db",
          }),
        ),
      ).toContain("not available");
    },
  );
});

describe("ephemeral defaults on Vercel", () => {
  it.each([
    ["database", resolveDatabase],
    ["storage", resolveStorage],
  ] as const)("fails the %s default when VERCEL is set", (_, resolve) => {
    expect(invalidMessage(resolve({ VERCEL: "1" }))).toContain("VERCEL");
  });

  it("fails forcing sqlite or local when VERCEL is set", () => {
    expect(
      invalidMessage(
        resolveDatabase({ VERCEL: "1", DATABASE_PROVIDER: "sqlite" }),
      ),
    ).toContain("VERCEL");
    expect(
      invalidMessage(
        resolveStorage({ VERCEL: "1", STORAGE_PROVIDER: "local" }),
      ),
    ).toContain("VERCEL");
  });

  it("keeps production on Vercel working with mongo and cloudinary", () => {
    const resolution = resolveServices({ ...PRODUCTION_ENV, VERCEL: "1" });
    expect(resolution.database).toMatchObject({
      kind: "ok",
      adapters: ["mongo"],
    });
    expect(resolution.storage).toMatchObject({
      kind: "ok",
      adapters: ["cloudinary"],
    });
  });
});

describe("resolveStorage", () => {
  it("fails when the cloudinary group is incomplete", () => {
    const message = invalidMessage(
      resolveStorage({
        CLOUDINARY_CLOUD_NAME: "cloud",
        CLOUDINARY_API_KEY: "key",
      }),
    );
    expect(message).toContain("CLOUDINARY_API_SECRET");
    expect(message).toContain("missing");
  });

  it("fails when cloudinary and vercel blob are both configured without forcing", () => {
    expect(
      invalidMessage(
        resolveStorage({
          CLOUDINARY_CLOUD_NAME: "cloud",
          CLOUDINARY_API_KEY: "key",
          CLOUDINARY_API_SECRET: "secret",
          BLOB_READ_WRITE_TOKEN: "blob",
        }),
      ),
    ).toContain("STORAGE_PROVIDER");
  });

  it("fails without configuration because the local default is not available yet", () => {
    expect(invalidMessage(resolveStorage({}))).toContain(
      "CLOUDINARY_CLOUD_NAME",
    );
  });

  it.each(["local", "s3", "vercel-blob"])(
    "fails when forcing %s, which is not available yet",
    (id) => {
      expect(
        invalidMessage(
          resolveStorage({
            STORAGE_PROVIDER: id,
            S3_BUCKET: "bucket",
            S3_ACCESS_KEY_ID: "id",
            S3_SECRET_ACCESS_KEY: "secret",
            BLOB_READ_WRITE_TOKEN: "blob",
          }),
        ),
      ).toContain("not available");
    },
  );

  it("fails when forcing cloudinary without its credentials", () => {
    expect(
      invalidMessage(resolveStorage({ STORAGE_PROVIDER: "cloudinary" })),
    ).toContain("needs CLOUDINARY_CLOUD_NAME");
  });
});

describe("resolveAnalytics", () => {
  it("is off outside production even when configured", () => {
    expect(
      resolveAnalytics({ ...PRODUCTION_ENV, NODE_ENV: "development" }),
    ).toMatchObject({
      kind: "ok",
      adapters: [],
      reason: "outside-production",
      evidence: [],
    });
  });

  it("is none by default", () => {
    expect(resolveAnalytics({ NODE_ENV: "production" })).toMatchObject({
      kind: "ok",
      adapters: [],
      reason: "default",
    });
  });

  it("turns everything off when forced to none", () => {
    expect(
      resolveAnalytics({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_ANALYTICS_PROVIDER: "none",
      }),
    ).toMatchObject({ kind: "ok", adapters: [], reason: "forced" });
  });

  it("keeps only the forced providers", () => {
    expect(
      resolveAnalytics({
        ...PRODUCTION_ENV,
        NEXT_PUBLIC_ANALYTICS_PROVIDER: "ga4",
      }),
    ).toMatchObject({ kind: "ok", adapters: ["ga4"], reason: "forced" });
  });

  it("fails when umami has a website id but no host", () => {
    expect(
      invalidMessage(
        resolveAnalytics({
          NODE_ENV: "production",
          NEXT_PUBLIC_UMAMI_WEBSITE_ID: "site",
        }),
      ),
    ).toContain("NEXT_PUBLIC_UMAMI_HOST");
  });

  it("fails when a configured provider has no adapter yet", () => {
    expect(
      invalidMessage(
        resolveAnalytics({
          NODE_ENV: "production",
          NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "example.com",
        }),
      ),
    ).toContain("not available");
  });

  it.each(["vercel", "posthog,mixpanel", "none,posthog"])(
    "fails when forced to %s",
    (value) => {
      expect(
        resolveAnalytics({
          ...PRODUCTION_ENV,
          NEXT_PUBLIC_ANALYTICS_PROVIDER: value,
        }).kind,
      ).toBe("invalid");
    },
  );

  it("fails when forcing posthog without its token", () => {
    expect(
      invalidMessage(
        resolveAnalytics({
          NODE_ENV: "production",
          NEXT_PUBLIC_ANALYTICS_PROVIDER: "posthog",
        }),
      ),
    ).toContain("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN");
  });
});

describe("resolveAuth", () => {
  it("fails without JWT_SECRET", () => {
    expect(
      invalidMessage(resolveAuth({ ...PRODUCTION_ENV, JWT_SECRET: "" })),
    ).toContain("JWT_SECRET");
  });

  it("fails without any OAuth pair", () => {
    expect(invalidMessage(resolveAuth({ JWT_SECRET: "secret" }))).toContain(
      "no OAuth provider",
    );
  });

  it("fails when an OAuth pair is half set", () => {
    expect(
      invalidMessage(
        resolveAuth({
          JWT_SECRET: "secret",
          GOOGLE_CLIENT_ID: "id",
          GOOGLE_CLIENT_SECRET: "secret",
          GITHUB_CLIENT_ID: "id",
        }),
      ),
    ).toContain("GITHUB_CLIENT_SECRET");
  });

  it("accepts a single provider", () => {
    expect(
      resolveAuth({
        JWT_SECRET: "secret",
        GITHUB_CLIENT_ID: "id",
        GITHUB_CLIENT_SECRET: "secret",
      }),
    ).toMatchObject({ kind: "ok", adapters: ["github"] });
  });
});
