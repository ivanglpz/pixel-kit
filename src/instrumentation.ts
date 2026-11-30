import { PHASE_PRODUCTION_BUILD } from "next/constants";
import {
  describeServices,
  readServiceEnv,
  resolveServices,
} from "@/config/services";

const STARTUP_FAILURE = "pixel-kit cannot start: invalid service configuration";

export function register(): void {
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const report = describeServices(resolveServices(readServiceEnv()));
  if (report.kind === "invalid") {
    throw new Error([STARTUP_FAILURE, ...report.messages].join("\n"));
  }
  report.lines.forEach((line) => console.info(line));
}
