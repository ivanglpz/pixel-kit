import { PHASE_PRODUCTION_BUILD } from "next/constants";
import {
  describeServices,
  readServiceEnv,
  resolveMigrationMode,
  resolveServices,
} from "@/config/services";

const STARTUP_FAILURE = "pixel-kit cannot start: invalid service configuration";

async function migrateAtStartup(): Promise<void> {
  const { migrateDatabase } = await import("@/db/migrate");
  const { describeMigrationRun } = await import("@/db/migrations/runner");
  try {
    describeMigrationRun(await migrateDatabase()).forEach((line) =>
      console.info(`[pixel-kit] ${line}`),
    );
  } catch (error) {
    console.info(`[pixel-kit] migrations: could not run: ${String(error)}`);
  }
}

export async function register(): Promise<void> {
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const env = readServiceEnv();
  const report = describeServices(resolveServices(env));
  if (report.kind === "invalid") {
    throw new Error([STARTUP_FAILURE, ...report.messages].join("\n"));
  }
  report.lines.forEach((line) => console.info(line));
  if (resolveMigrationMode(env) === "startup") await migrateAtStartup();
}
