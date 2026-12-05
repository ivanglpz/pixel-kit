# Self-hosting pixel-kit

pixel-kit is one Next.js app: the editor, the API and the MCP server run in the same process. The database, file storage and analytics sit behind ports. This repo ships one adapter per port, the ones the hosted instance uses: MongoDB, Cloudinary, PostHog and Google Analytics. To use another provider, write an adapter for its port. The sections below say where each port is defined and where an adapter plugs in; they are written so a coding agent can follow them.

**Your instance is your responsibility.** Connecting a provider, writing and maintaining its adapter, backups, and moving data between providers are up to whoever installs pixel-kit. The project ships no migration tools between databases or storages.

## Run it with the included adapters

Needs Node 24 and pnpm 11, and MongoDB 6+ as a **replica set**, because the app uses transactions. Atlas already is one; with your own `mongod`, start it with `--replSet rs0` and run `rs.initiate()` once.

| Variable                                                               | Required    | What it is                                                                      |
| ---------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------- |
| `MONGO_URI`                                                            | Yes         | MongoDB connection string                                                       |
| `JWT_SECRET`                                                           | Yes         | Long random string that signs sessions (`openssl rand -hex 32`)                 |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Yes         | Uploaded images and thumbnails                                                  |
| `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`                            | One pair    | Google sign-in, callback `<origin>/api/auth/google/callback`                    |
| `GITHUB_CLIENT_ID` + `GITHUB_CLIENT_SECRET`                            | One pair    | GitHub sign-in, callback `<origin>/api/auth/github/callback`                    |
| `OPENAI_APPS_CHALLENGE`                                                | No          | Domain-verification token OpenAI serves at `/.well-known/openai-apps-challenge` |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST`        | No          | PostHog analytics                                                               |
| `NEXT_PUBLIC_GOOGLE_ANALYTIS`                                          | No          | Google Analytics id (spelled this way in the code)                              |
| `NEXT_PUBLIC_SITE_URL`                                                 | Recommended | Public address, used for canonical links and social cards                       |
| `PROJECT_TEMPLATE`                                                     | No          | Id of a project copied into every new account                                   |

At least one OAuth pair is required. `NEXT_PUBLIC_*` values are baked in by `pnpm build`, so set them before building. Analytics only runs with `NODE_ENV=production`.

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm dlx tsx --env-file=.env.local scripts/create-indexes.ts   # once per new database, safe to repeat
pnpm start                                                      # port 3000; -p for another
```

When the server starts, `register()` (`src/instrumentation.ts:10`) resolves every port from the environment. It logs one line per port with variable names, never values, for example `[pixel-kit] database: mongo (detected MONGO_URI)`. If a config is missing or half set, it throws and lists every problem; without `MONGO_URI` the error points back to this file. Use a Debian-based image, not Alpine, because the server draws images with `@napi-rs/canvas`. The server applies pending data migrations when it starts (set `MIGRATE_ON_START=false` to turn that off and run `pnpm migrate` yourself); with a database other than Mongo, write a `MigrationStore` adapter too, as described in [ARCHITECTURE.md](ARCHITECTURE.md#11-data-migrations). Older databases may need the scripts in [scripts/README.md](scripts/README.md). For MCP, see [MCP.md](MCP.md) and use `<your-url>/api/mcp`.

## Ports

| Port      | Interface                                                                                                   | Reference adapter                                                    | Registered in                                                                                                                  | Env read in                                                               | Contract test                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Database  | `Database` `src/db/ports/repositories.ts:250` (repositories above it, records in `src/db/ports/records.ts`) | `MONGO_DATABASE` `src/db/adapters/mongo/database.ts:36`              | `getDatabase` `src/db/ports/database.ts:7`                                                                                     | `readMongoConfig` `src/db/adapters/mongo/config.ts:8`                     | `describeDatabaseContract` `src/db/ports/contract.ts:80`, run by `src/db/adapters/mongo/mongo.contract.test.ts:28`      |
| Storage   | `StorageProvider` `src/storage/types.ts:46`                                                                 | `createCloudinaryProvider` `src/storage/providers/cloudinary.ts:196` | `STORAGE_PROVIDERS` `src/storage/registry.ts:7`                                                                                | `requireCloudinaryConfig` `src/storage/providers/cloudinary.config.ts:23` | `describeStorageContract` `src/storage/contract.ts:29`, run by `src/storage/providers/cloudinary.contract.test.ts:100`  |
| Analytics | `AnalyticsClientAdapter` `src/analytics/types.ts:21`, `AnalyticsServerAdapter` `src/analytics/types.ts:34`  | PostHog `src/analytics/adapters/posthog.ts`, `posthog.server.ts`     | browser `loadConfiguredAdapters` `src/analytics/client.ts:151`; server `configuredServerAdapters` `src/analytics/server.ts:32` | `readPosthogConfig` `src/analytics/adapters/posthog.config.ts:4`          | `describeAnalyticsContract` `src/analytics/contract.ts:76`, run by `src/analytics/adapters/posthog.contract.test.ts:88` |

Google Analytics has no adapter object: `src/components/seo.tsx` renders its script tag when `ga4` is active.

Detection lives in one pure function, `resolveServices` (`src/config/services.ts:377`). It is built on `resolveSingle` (`:168`) for the database and storage, and on `resolveAnalytics` (`:326`), which allows several providers at once. Each provider is a group of variables: `DATABASE_GROUPS` (`:70`), `STORAGE_GROUPS` (`:75`) and `ANALYTICS_GROUPS` (`:83`). A provider is used when its whole group is set. `DATABASE_PROVIDER`, `STORAGE_PROVIDER` and `NEXT_PUBLIC_ANALYTICS_PROVIDER` always win over detection and are needed when more than one group is set; the analytics one also takes `none` or a comma-separated subset.

## Add an adapter

1. **Id.** Add it to the port's id list:
   - database: `DATABASE_ADAPTER_IDS` (`src/config/services.ts:31`);
   - storage: `STORAGE_PROVIDER_IDS` (`src/domain/assets.ts:2`). The Mongo asset schema uses it as an enum, so stored assets record their provider;
   - analytics: `ANALYTICS_PROVIDER_IDS` (`src/analytics/types.ts:7`).
2. **Variables.** Add the provider's variable group to the matching `*_GROUPS` table in `src/config/services.ts`. Browser analytics variables also go in `PUBLIC_ANALYTICS_ENV` (`:101`).
3. **Config.** Read the variables in a pure `read<Id>Config(env: ServiceEnv)` inside a `*.config.ts` next to the adapter. Then add the variable names to `SERVICE_VARIABLE` in `eslint/pixel-kit/rules/env-only-in-config.mjs:2`. The `pixel-kit/env-only-in-config` lint rule fails any other read of those variables.
4. **Adapter.** Implement the interface from the table. A database adapter implements every repository plus `transaction`, which must be atomic. Writes that check and then write need a conditional update or a unique index.
5. **Register.** Branch on `resolution.adapters[0]` in `getDatabase`, add an entry to `STORAGE_PROVIDERS`, or load the analytics adapter in `client.ts` and `server.ts`. `pixel-kit/import-boundaries` in `eslint.config.mjs` keeps driver imports inside the adapter folder. Follow how the zones for `mongoose` and `src/db/adapters/mongo/` are written.
6. **Contract.** Call the port's `describe*Contract` from a `<id>.contract.test.ts` next to the adapter. The adapter is done when that suite passes, along with `pnpm lint` and `pnpm exec tsc --noEmit`.
