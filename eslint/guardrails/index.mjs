import * as rule0 from "./rules/cache-policy-constant.mjs";
import * as rule1 from "./rules/client-imports-server.mjs";
import * as rule2 from "./rules/context-menu-fixed-style.mjs";
import * as rule3 from "./rules/effects-in-hooks.mjs";
import * as rule4 from "./rules/env-through-config.mjs";
import * as rule5 from "./rules/hook-body-order.mjs";
import * as rule6 from "./rules/import-boundaries.mjs";
import * as rule7 from "./rules/no-comments.mjs";
import * as rule8 from "./rules/no-default-export.mjs";
import * as rule9 from "./rules/no-delete.mjs";
import * as rule10 from "./rules/no-enum.mjs";
import * as rule11 from "./rules/no-let.mjs";
import * as rule12 from "./rules/no-manual-memoization.mjs";
import * as rule13 from "./rules/no-member-assignment.mjs";
import * as rule14 from "./rules/no-module-cache.mjs";
import * as rule15 from "./rules/no-mutating-array-methods.mjs";
import * as rule16 from "./rules/no-process-exit.mjs";
import * as rule17 from "./rules/no-state-mutation.mjs";
import * as rule18 from "./rules/no-unnecessary-use-client.mjs";
import * as rule19 from "./rules/pure-components.mjs";
import * as rule20 from "./rules/query-key-constant.mjs";
import * as rule21 from "./rules/require-disable-reason.mjs";
import * as rule22 from "./rules/restrict-timers.mjs";
import * as rule23 from "./rules/rules-of-hooks.mjs";
import * as rule24 from "./rules/share-paths-through-builders.mjs";
import * as rule25 from "./rules/thin-api-routes.mjs";
import * as rule26 from "./rules/thin-routes.mjs";

export const guardrailsPlugin = {
  meta: { name: "guardrails" },
  rules: {
    "cache-policy-constant": Object.values(rule0)[0],
    "client-imports-server": Object.values(rule1)[0],
    "context-menu-fixed-style": Object.values(rule2)[0],
    "effects-in-hooks": Object.values(rule3)[0],
    "env-through-config": Object.values(rule4)[0],
    "hook-body-order": Object.values(rule5)[0],
    "import-boundaries": Object.values(rule6)[0],
    "no-comments": Object.values(rule7)[0],
    "no-default-export": Object.values(rule8)[0],
    "no-delete": Object.values(rule9)[0],
    "no-enum": Object.values(rule10)[0],
    "no-let": Object.values(rule11)[0],
    "no-manual-memoization": Object.values(rule12)[0],
    "no-member-assignment": Object.values(rule13)[0],
    "no-module-cache": Object.values(rule14)[0],
    "no-mutating-array-methods": Object.values(rule15)[0],
    "no-process-exit": Object.values(rule16)[0],
    "no-state-mutation": Object.values(rule17)[0],
    "no-unnecessary-use-client": Object.values(rule18)[0],
    "pure-components": Object.values(rule19)[0],
    "query-key-constant": Object.values(rule20)[0],
    "require-disable-reason": Object.values(rule21)[0],
    "restrict-timers": Object.values(rule22)[0],
    "rules-of-hooks": Object.values(rule23)[0],
    "share-paths-through-builders": Object.values(rule24)[0],
    "thin-api-routes": Object.values(rule25)[0],
    "thin-routes": Object.values(rule26)[0],
  },
};
