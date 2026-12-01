import { appRoutesThroughBuilders } from "./rules/app-routes-through-builders.mjs";
import { cachePolicyConstant } from "./rules/cache-policy-constant.mjs";
import { effectsInHooks } from "./rules/effects-in-hooks.mjs";
import { envOnlyInConfig } from "./rules/env-only-in-config.mjs";
import { gateAccountActions } from "./rules/gate-account-actions.mjs";
import { featureFolders } from "./rules/feature-folders.mjs";
import { featurePublicApi } from "./rules/feature-public-api.mjs";
import { fontsThroughCatalog } from "./rules/fonts-through-catalog.mjs";
import { hookBodyOrder } from "./rules/hook-body-order.mjs";
import { importBoundaries } from "./rules/import-boundaries.mjs";
import { lazyIconSets } from "./rules/lazy-icon-sets.mjs";
import { noAllocInHot } from "./rules/no-alloc-in-hot.mjs";
import { noComments } from "./rules/no-comments.mjs";
import { noDecorativeGradients } from "./rules/no-decorative-gradients.mjs";
import { noDefaultExport } from "./rules/no-default-export.mjs";
import { noLiteralUiText } from "./rules/no-literal-ui-text.mjs";
import { noManualMemoization } from "./rules/no-manual-memoization.mjs";
import { noModuleCache } from "./rules/no-module-cache.mjs";
import { noMutatingArrayMethods } from "./rules/no-mutating-array-methods.mjs";
import { noRawInstanceId } from "./rules/no-raw-instance-id.mjs";
import { oauthAccountsSingleWriter } from "./rules/oauth-accounts-single-writer.mjs";
import { queryKeyConstant } from "./rules/query-key-constant.mjs";
import { queryThroughOwner } from "./rules/query-through-owner.mjs";
import { requireDisableReason } from "./rules/require-disable-reason.mjs";
import { restrictTimers } from "./rules/restrict-timers.mjs";
import { roleChecksThroughPermissions } from "./rules/role-checks-through-permissions.mjs";
import { storeThroughFactory } from "./rules/store-through-factory.mjs";

export const pixelKitPlugin = {
  meta: { name: "pixel-kit" },
  rules: {
    "app-routes-through-builders": appRoutesThroughBuilders,
    "cache-policy-constant": cachePolicyConstant,
    "effects-in-hooks": effectsInHooks,
    "env-only-in-config": envOnlyInConfig,
    "feature-folders": featureFolders,
    "feature-public-api": featurePublicApi,
    "fonts-through-catalog": fontsThroughCatalog,
    "gate-account-actions": gateAccountActions,
    "hook-body-order": hookBodyOrder,
    "import-boundaries": importBoundaries,
    "lazy-icon-sets": lazyIconSets,
    "no-alloc-in-hot": noAllocInHot,
    "no-comments": noComments,
    "no-decorative-gradients": noDecorativeGradients,
    "no-default-export": noDefaultExport,
    "no-literal-ui-text": noLiteralUiText,
    "no-manual-memoization": noManualMemoization,
    "no-module-cache": noModuleCache,
    "no-mutating-array-methods": noMutatingArrayMethods,
    "no-raw-instance-id": noRawInstanceId,
    "oauth-accounts-single-writer": oauthAccountsSingleWriter,
    "query-key-constant": queryKeyConstant,
    "query-through-owner": queryThroughOwner,
    "require-disable-reason": requireDisableReason,
    "restrict-timers": restrictTimers,
    "store-through-factory": storeThroughFactory,
    "role-checks-through-permissions": roleChecksThroughPermissions,
  },
};
