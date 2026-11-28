import { createSessionRegistry, MAX_LIVE_SESSIONS } from "./sessions";

export const editorSessions = createSessionRegistry(MAX_LIVE_SESSIONS);
