import type { ServiceEnv } from "@/server/services";

export interface Ga4Config {
  readonly measurementId: string;
}

export function readGa4Config(env: ServiceEnv): Ga4Config | null {
  const measurementId = env.NEXT_PUBLIC_GOOGLE_ANALYTIS?.trim();
  return measurementId ? { measurementId } : null;
}
