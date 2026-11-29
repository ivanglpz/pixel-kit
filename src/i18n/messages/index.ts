import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { es } from "./es";

export const MESSAGES = { en, es } as const satisfies Record<Locale, Messages>;
