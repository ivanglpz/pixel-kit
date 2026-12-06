import { guardrailsConfig } from "./eslint/guardrails/config.mjs";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";
import { pixelKitPlugin } from "./eslint/pixel-kit/index.mjs";

const SOURCE_FILES = ["src/**/*.{ts,tsx}", "scripts/**/*.ts"];
const SERVER_FILES = [
  "src/pages/api/**/*.ts",
  "src/db/**/*.ts",
  "src/mcp/**/*.ts",
  "scripts/**/*.ts",
];
const HOOK_FILES = [
  "src/editor/hooks/**",
  "src/editor/bridge/**",
  "src/hooks/**",
  "**/use*.{ts,tsx}",
];
const TIMER_FILES = [
  ...HOOK_FILES,
  "src/editor/renderer/**",
  "src/editor/core/**",
];
const ROUTE_FILES = ["src/pages/**"];
const ROLE_CHECK_FILES = [
  "src/pages/api/**",
  "src/db/**",
  "src/components/**",
  "src/hooks/**",
  "src/features/**",
  "src/mcp/**",
];
const ROLE_SCHEMA_FILES = ["src/db/adapters/mongo/schemas/**"];
const TRANSLATED_FILES = [
  "src/**/*.tsx",
  "src/hooks/**/*.ts",
  "src/features/*/hooks/**/*.ts",
  "src/features/*/stores/**/*.ts",
];

const UNTRANSLATED_TEXT = ["Pixel kit", "Pixel Kit", "GitHub", "Aa"];

const ROUTE_BUILDER_FILES = ["src/config/routes.ts"];

const FORBIDDEN_LIBRARIES =
  "^(jotai|jotai-tanstack-query|konva|react-konva)(/|$)";
const EDITOR_PUBLIC_API_HINT =
  "Import from the editor's public entry points (`@/editor`, `@/editor/ui`, `@/editor/projects`, `@/editor/sessions`, `@/editor/document`, `@/editor/shell`, `@/editor/agent`, `@/editor/server-raster`, `@/editor/guestRecords`) and, if what you need is not exported there, add it to the entry point that matches its concern. Never reach into `@/editor/<folder>/...` (rule .claude/rules/architecture.md, skill feature-architecture).";

const ICON_REGISTRY_HINT =
  "Icon set imported outside the icon registry. Every catalog goes through catalogs.ts and a provider so it loads lazily, is searchable from the index, shows its license and is sanitized before insertion. Fix: add the set to src/editor/icon-catalogs/catalogs.ts (or a provider in providers/) and use useIconSets/useInsertIcon. See: planning/icon-catalogs/spec.md";

const IMMUTABLE_CACHE_RESTRICTION = {
  name: "@/utils/cache-control",
  importNames: ["IMMUTABLE_CACHE_CONTROL"],
  message:
    "An immutable response is cached for a year with no purge. Only `sendImmutablePublicPage` in src/pages/api/projects/[id]/public/[pageId].ts sets it, and it takes a `VerifiedPublicPage` whose rev was read again after the rows (src/db/publicProjects.ts).",
};

const ORGANIZATION_LIST_EDITOR_FILES =
  "src/editor/guest/hooks/useImportGuestProjects.ts";

const ORGANIZATION_LIST_RESTRICTION = {
  name: "@/features/organizations",
  importNames: ["useOrganizations"],
  message:
    "useOrganizations() pide /api/organizations/byList siempre, y el editor también se monta sin sesión (/guest), donde da 401. Arreglo: useOrganization(organizationId) de @/features/organizations, que usa skipToken cuando el id es null. Ver: planning/guest-mode/spec.md.",
};

const PUBLIC_VIEW_MESSAGE =
  "The public share view mounts canvas, input and public without a session, so a hook here that fetches the editor document or the user's organizations fires 401s (retried) for anonymous visitors and downloads the whole project again for members. Compute it in EditorView and pass it down as a prop (`NativeStage canEdit`).";

const PUBLIC_VIEW_ORGANIZATION_RESTRICTION = {
  name: "@/features/organizations",
  importNames: ["useOrganizations", "useOrganizationRole"],
  message: PUBLIC_VIEW_MESSAGE,
};

const IMPORT_BOUNDARIES = [
  {
    files: "^src/editor/core/",
    forbid: [
      {
        source: "^(react|react-dom|next)(/|$)",
        allowTypeImports: false,
        message:
          "The editor core is pure TypeScript: no React, no Next. React reaches the core only through `src/editor/bridge` hooks. Move this code to a hook in `bridge/` that calls the core (`.claude/project.md`, Settled decisions; skill feature-architecture).",
      },
      {
        source: "^src/(?!editor/core/)",
        allowTypeImports: false,
        message:
          "The editor core never imports bridge, renderer, canvas, components, hooks or anything outside `src/editor/core`: dependencies point towards the core, never out of it. Pass what you need in as an argument, or move the caller to `bridge/` (`.claude/project.md`, Settled decisions; skill feature-architecture).",
      },
    ],
  },
  {
    files:
      "^src/editor/(?!core/|bridge/|renderer/|input/|icon-catalogs/|public/|utils/|constants/|guest/(utils|hooks)/|[^/]+\\.tsx?$)",
    forbid: [
      {
        source: "^src/editor/core/",
        allowTypeImports: true,
        message:
          'Components, sidebar, canvas and hooks import the core only as types: `import type { Shape } from "../core/types"`. Behavior goes through the `bridge/` hooks (`useDispatch`, `useCoreSelector`), so React never touches core state directly (`.claude/project.md`, Settled decisions).',
      },
    ],
  },
  {
    files: "^src/editor/(canvas|input|public)/",
    forbid: [
      {
        source:
          "^src/editor/hooks/project/(useProject|useProjectSession|useCanEditProject)(\\.tsx?)?$|^src/hooks/useProjects(\\.tsx?)?$",
        allowTypeImports: true,
        message: PUBLIC_VIEW_MESSAGE,
      },
    ],
  },
  {
    files: "^src/editor/guest/(?!services/)",
    forbid: [
      {
        source:
          "^src/(features/[^/]+/)?services/|^src/editor/services/(?!public-projects(\\.tsx?)?$)|^src/features/(assets|asset-library)(/|$)|^src/editor/hooks/project/(useAutosave|useSaveChanges|useSaveThumbnail|useThumbnailSync|useExternalChanges|useProjectRevision|useProject)(\\.tsx?)?$|^src/editor/components/(Autosave|ThumbnailSync|VariablesSync|ProjectPageLoader)(\\.tsx?)?$",
        allowTypeImports: false,
        message:
          "Servicio con red importado en el modo invitado. El invitado no tiene sesión: autosave, subida y MCP devuelven 401 y el proyecto solo vive en IndexedDB. Arreglo: guarda con useGuestLocalSave o pide cuenta con useAccountGate().runOrGate; la red del invitado vive en src/editor/guest/services/guest-projects.ts. Ver: planning/guest-mode/spec.md.",
      },
    ],
  },
  {
    files: "^src/(components/|hooks/(?!useProjects\\.ts$)|utils/|lib/|config/)",
    forbid: [
      {
        source: "^src/(features|editor|services|server|db|mcp)(/|$)",
        allowTypeImports: false,
        message:
          "Código compartido importó una feature. Shared no conoce dominios: si importa uno, cada feature que lo usa arrastra a la otra. Arreglo: mueve el archivo a la feature dueña o recibe el dato por props o argumentos. Ver: skill feature-architecture §1.",
      },
    ],
  },
  {
    files: "^src/domain/",
    forbid: [
      {
        source:
          "^src/(features|services|server|db|mcp|config)(/|$)|^src/editor/(?!(document|variables)(\\.tsx?)?$)",
        allowTypeImports: false,
        message:
          "src/domain importó una feature, un servicio, el servidor, src/config o el editor. domain son tipos y reglas puras que comparten cliente y servidor, y config (rutas, seo, servicios) depende de domain, nunca al revés; del editor solo puede leer el modelo puro (@/editor/document, @/editor/variables). Arreglo: mueve la pieza a la feature o a src/db, o recibe el dato por argumento. Ver: ARCHITECTURE.md §2.",
      },
    ],
  },
  {
    files: "^src/features/account/",
    forbid: [
      {
        source: "^src/editor/projects(\\.tsx?)?$",
        allowTypeImports: false,
        message:
          "account importó @/editor/projects. Esa entrada exporta useTabs, que lee useUser de account: el import forma un ciclo editor↔account por los barrels. Arreglo: para cerrar editores abiertos usa la entrada hoja @/editor/sessions; otro helper puro va a domain. Ver: ARCHITECTURE.md §2.",
      },
    ],
  },
  {
    files: "^src/features/(account|organizations|projects|assets|variables)/",
    forbid: [
      {
        source:
          "^src/features/(dashboard|asset-library|members|public-gallery|marketing)(/|$)|^src/pages/",
        allowTypeImports: false,
        message:
          "Una feature base importó una de arriba. Las bases las usan el editor y las pantallas; si importan hacia arriba se forma un ciclo. Arreglo: mueve la pieza a la capa de arriba o recibe el dato por argumento o callback. Ver: ARCHITECTURE.md §2.",
      },
    ],
  },
  {
    files: "^src/editor/",
    forbid: [
      {
        source:
          "^src/features/(dashboard|asset-library|members|public-gallery|marketing)(/|$)|^src/pages/",
        allowTypeImports: false,
        message:
          "El editor importó una feature de pantalla. Las pantallas montan el editor; si el editor las importa se forma un ciclo. Arreglo: mueve la pieza a una feature base o recibe el dato por props. Ver: ARCHITECTURE.md §2.",
      },
    ],
  },
  {
    files: ".*",
    forbid: [
      {
        source: FORBIDDEN_LIBRARIES,
        allowTypeImports: false,
        message:
          "Jotai and Konva were removed from the app. Client state outside the editor is a small store in `src/stores` built with `createListeners` or `createLocalStorageCell` (`src/lib`) and read with `useStore`; the canvas is drawn by `src/editor/renderer`; server data goes through TanStack Query (`.claude/project.md`, Settled decisions).",
      },
    ],
  },
  {
    files: "^(?!src/editor/icon-catalogs/(catalogs\\.ts|providers/)|scripts/)",
    forbid: [
      {
        source:
          "^(@iconify-json/|@iconify/utils(/|$)|lucide-static(/|$))|^src/editor/icon-catalogs/data/",
        allowTypeImports: false,
        message: ICON_REGISTRY_HINT,
      },
    ],
  },
  {
    files: "^src/editor/icon-catalogs/",
    forbid: [
      {
        source: "^(react|react-dom|next)(/|$)|^@tanstack/",
        allowTypeImports: false,
        message:
          "The icon registry and its providers are pure TypeScript: no React, Next or TanStack. React reaches them through the hooks in `src/editor/pickers/icon` (useIconSets, useIconSearch, useInsertIcon). See: planning/icon-catalogs/spec.md",
      },
    ],
  },
  {
    files: "^src/editor/(components|sidebar|pickers)/",
    forbid: [
      {
        source: "^src/editor/icon-catalogs/providers/",
        allowTypeImports: false,
        message:
          "Components never build icon SVG through a provider. Insert through useInsertIcon, which sanitizes the markup, and read previews through the registry. See: planning/icon-catalogs/spec.md",
      },
    ],
  },
  {
    files: "^(src/(?!editor/)|scripts/)",
    forbid: [
      {
        source: "^src/editor/[^/]+/",
        allowTypeImports: false,
        message: EDITOR_PUBLIC_API_HINT,
      },
    ],
  },
  {
    files: "^(?!src/analytics/adapters/)",
    forbid: [
      {
        source: "^posthog-js(/|$)",
        allowTypeImports: false,
        message:
          "posthog-js imported outside its analytics adapter. Analytics is off by default and every provider goes through the port, so a direct SDK import ships PostHog in the bundle and sends events even when another adapter (or none) is active. Fix: call `track`, `identifyUser`, `resetUser` or `trackPageview` from `@/analytics/client` (or `captureServerEvent` from `@/analytics/server`), and put SDK code in `src/analytics/adapters/posthog.ts` (planning/self-host-ports/spec.md, Analítica).",
      },
    ],
  },
  {
    files: "^src/(pages|mcp)/",
    forbid: [
      {
        source: "^mongoose(/|$)|^src/db/adapters/",
        allowTypeImports: false,
        message:
          "Pages, API routes and the MCP server reach the database only through the repositories (`getDatabase()` in `@/db/ports/database`) or a module in `src/db/*`, never through mongoose, a model or an adapter, so every database adapter serves them the same way. Validate ids with `isEntityId` from `@/domain/ids`. Fix: add the method to the port in `src/db/ports/repositories.ts` and its adapters (planning/self-host-ports/spec.md, Guardrails).",
      },
    ],
  },
  {
    files: "^src/(?!db/adapters/|db/ports/database\\.ts$)",
    forbid: [
      {
        source: "^src/db/adapters/",
        allowTypeImports: false,
        message:
          "A database adapter is imported outside its composition root (`src/db/ports/database.ts`). Modules in `src/db` have to work with any adapter. Fix: use `getDatabase()` or the `tx` of `db.transaction`, and add the method you need to the port in `src/db/ports/repositories.ts` and its adapters (planning/self-host-ports/spec.md, Guardrails).",
      },
    ],
  },
  {
    files: "^(?!src/db/adapters/|scripts/)",
    forbid: [
      {
        source: "^mongoose(/|$)|^src/db/adapters/mongo/schemas/",
        allowTypeImports: false,
        message:
          "mongoose or a Mongoose model is imported outside the Mongo adapter. Domain code, routes and the client have to run on any database adapter, and a model import ties them to MongoDB (and ships mongoose to the bundle when the file reaches the client). Fix: call `getDatabase()` or the `tx` of `db.transaction` and add the method you need to the port in `src/db/ports/repositories.ts` and to `src/db/adapters/mongo/*`; client DTOs (`IProject`, `IUser`) live in `src/domain/types.ts` and records in `src/db/ports/records.ts`. Only `src/db/adapters/**` and the Mongo migration scripts in `scripts/` import mongoose (planning/self-host-ports/spec.md, Guardrails).",
      },
    ],
  },
  {
    files: "^src/mcp/",
    forbid: [
      {
        source:
          "^src/db/adapters/mongo/schemas/|^mongoose(/|$)|^src/(features/[^/]+/)?services/|^(react|react-dom)(/|$)|^@tanstack/",
        allowTypeImports: false,
        message:
          "The MCP server reads and writes data only through the services in `src/db/*` (authorizeProject, loadAgentDocument, accessTokens…) and the editor only through `@/editor/agent` or `@/editor/server-raster`. Models, mongoose, client services, React and TanStack stay out of `src/mcp`. Fix: add the function you need to a service in `src/db/` and call it (planning/mcp-server/spec.md, Guardrails).",
      },
    ],
  },
  {
    files: "^(?!src/editor/renderer/server/)",
    forbid: [
      {
        source: "^@napi-rs/canvas(/|$)",
        allowTypeImports: false,
        message:
          "`@napi-rs/canvas` is a native binary that only runs on the server. Importing it elsewhere pulls it into the client bundle. Fix: rasterize through `@/editor/server-raster`, which wraps `src/editor/renderer/server/` (planning/mcp-server/spec.md, Guardrails).",
      },
    ],
  },
  {
    files: "^(?!src/mcp/|src/pages/api/mcp\\.ts$|src/pages/api/og/)",
    forbid: [
      {
        source:
          "^(src/editor/server-raster|@modelcontextprotocol/sdk|@toon-format/toon)(/|\\.|$)",
        allowTypeImports: false,
        message:
          "The MCP SDK, TOON and the server rasterizer belong to the MCP server (and the share-card route `src/pages/api/og/`) only, so they never reach the client bundle. Fix: move this code into `src/mcp/` and expose what the app needs through a `src/db` service or an API route (planning/mcp-server/spec.md, Guardrails).",
      },
    ],
  },
  {
    files: "^(?!src/storage/providers/)",
    forbid: [
      {
        source: "^cloudinary(/|$)",
        allowTypeImports: false,
        message:
          "Cloudinary imported outside its adapter. Once the SDK shows up in another file, switching providers stops being a matter of writing an adapter. Fix: use `getStorageProvider` or `getActiveStorageProvider` from `src/storage/registry.ts` and the services in `src/db/assets.ts`; if an operation is missing, add it to `StorageProvider` and to `src/storage/providers/cloudinary.ts` (planning/asset-storage/spec.md).",
      },
    ],
  },
  {
    files: "^src/(?!storage/|db/|pages/api/)",
    forbid: [
      {
        source: "^src/storage/",
        allowTypeImports: false,
        message:
          "Server storage imported from client code. It drags the provider SDK and its credentials into the bundle. Fix: call the assets service from a hook in `src/features/assets`; the shared types live in `src/domain/assets.ts` (skill feature-architecture).",
      },
    ],
  },
  {
    files: "^(?!src/db/|scripts/)",
    forbid: [
      {
        source: "^src/db/adapters/mongo/schemas/assets",
        allowTypeImports: false,
        message:
          "The Asset model is used outside its service. Routes are thin, and a loose query skips the provider deletion and the usage count. Fix: use the functions in `src/db/assets.ts` and add the missing one there (`.claude/project.md`, Settled decisions).",
      },
    ],
  },
  {
    files:
      "^src/(?!(.+/)?(hooks|services|stores)/)(?!(.+/)?use[A-Z][^/]*\\.tsx?$)",
    forbid: [
      {
        source: "^src/(.+/)?services/",
        allowTypeImports: true,
        message:
          "Servicio HTTP importado fuera de un hook. Llamarlo desde un componente o util salta la caché, las invalidaciones y el estado de carga. Arreglo: usa el hook use<Recurso> de la feature dueña; los tipos compartidos van en su types.ts o en src/domain. Ver: .claude/rules/architecture.md.",
      },
    ],
  },

  {
    files: "^src/editor/renderer/",
    forbid: [
      {
        source: "^src/editor/(core/variables(/|$)|variables$)",
        allowTypeImports: true,
        message:
          "El renderer importó variables. El Worker solo dibuja valores ya resueltos en el core. Arreglo: lee el literal del RenderNode; la resolución vive en src/editor/core/variables/resolve.ts y corre en reduceCommand. Ver: planning/design-system/spec.md.",
      },
    ],
  },

  {
    files: "^(?!src/db/|scripts/)",
    forbid: [
      {
        source: "^src/db/adapters/mongo/schemas/variableCollections",
        allowTypeImports: false,
        message:
          "El modelo de variables se usa fuera de su servicio. Una query suelta salta el CAS por rev y el parseo de la colección. Arreglo: usa las funciones de src/db/variables.ts y agrega ahí la que falte. Ver: planning/design-system/spec.md.",
      },
    ],
  },
];

const ANALYTICS_SILENCE_MESSAGE =
  "Un rage click o un dead click es una señal de UX: no se excluye del tracking. Arreglo: corrige la causa en la UI, el copy o la interacción. Para tapar contenido en las grabaciones usa ANALYTICS_RECORDING_BLOCK_CLASS (src/utils/analytics.ts), que no toca los rage clicks.";

const RESTRICTED_SYNTAX = [
  {
    selector: "TSEnumDeclaration",
    message:
      '`enum` emits runtime code and breaks tree shaking. Use an `as const` array or object and derive the union: `export const SHAPE_TOOLS = ["rect", "frame"] as const; export type ShapeTool = (typeof SHAPE_TOOLS)[number];` (skill functional-react).',
  },
  {
    selector: "VariableDeclaration[kind='let']",
    message:
      "`let` invites mutation. Build the value with an expression: `map`, `filter`, `reduce`, `Object.fromEntries`, or a module-level function with early returns that returns it. For a value assigned inside `try`, write a function that returns `T | null` (skill functional-react).",
  },
  {
    selector:
      "CallExpression[callee.type=/^(ArrowFunctionExpression|FunctionExpression)$/]",
    message:
      'An IIFE hides a branch inside an expression. Extract a named module-level function with early returns (`function formatSaveLabel(...)`), or derive a `status` value and render one `{status === "loading" && ...}` block per state (skills functional-react, component-structure).',
  },
  {
    selector:
      "LogicalExpression[operator='??'][right.type='Literal'][right.value='']",
    message:
      '`?? ""` invents a value for missing data and the UI shows an empty string as if it were real. Fix the type so the value cannot be missing, or render the empty/error state when it is `null` (rule .claude/rules/errors.md, No silent fallbacks). Never just change the operator.',
  },
  {
    selector:
      "LogicalExpression[operator='??'][right.type='Literal'][right.value=0]",
    message:
      "`?? 0` hides a missing number (a total, a size, a count). Fix the type or the origin so it always arrives, or branch on `null` and show the empty/error state (rule .claude/rules/errors.md, No silent fallbacks).",
  },
  {
    selector:
      "LogicalExpression[operator='??'][right.type='Identifier'][right.name='undefined']",
    message:
      "`?? undefined` is a no-op fallback that hides a missing value. Convert at the source with `?? null` where absence is real, or fix the type (rule .claude/rules/code-style.md, No `undefined` returns).",
  },
  {
    selector:
      "LogicalExpression[operator='||'][right.type='Literal'][right.value='']",
    message:
      '`|| ""` turns every falsy value into an invented empty string. Fix the type or the origin so the value always exists, or render the empty/error state (rule .claude/rules/errors.md, No silent fallbacks).',
  },
  {
    selector:
      "LogicalExpression[operator='||'][right.type='Literal'][right.value=0]",
    message:
      "`|| 0` turns a missing value, or a real 0, into 0. Fix the type or the origin so the number always arrives (rule .claude/rules/errors.md, No silent fallbacks).",
  },
  {
    selector: "Literal[value=/ph-no-(capture|rageclick)/]",
    message: ANALYTICS_SILENCE_MESSAGE,
  },
  {
    selector: "TemplateElement[value.raw=/ph-no-(capture|rageclick)/]",
    message: ANALYTICS_SILENCE_MESSAGE,
  },
  {
    selector: "Property[key.name='css_selector_ignorelist']",
    message: ANALYTICS_SILENCE_MESSAGE,
  },
  {
    selector: "Property[key.name='$geoip_disable']",
    message:
      "`$geoip_disable` silencia la ubicación de los eventos de servidor. Arreglo: manda la IP del cliente como `$ip` con `readClientIp(req.headers)` (src/analytics/client-ip.ts).",
  },
];

const PROJECT_DATA_MESSAGE =
  "`projects.data` is the legacy JSON copy of the document and the app no longer reads it: every project lives in `pages` and `nodes`. Read the document with `readProjectRows`, `readProjectDocumentState` or `withResolvedData` from src/db/projectDocument.ts. Only scripts/ may touch `data` (migration and cleanup).";

const PROJECT_DATA_SYNTAX = [
  {
    selector:
      "CallExpression[callee.property.name='select'] > Literal[value=/(^|\\s)\\+?data(\\s|$)/]",
    message: PROJECT_DATA_MESSAGE,
  },
  {
    selector:
      "CallExpression[callee.property.name='select'] > ObjectExpression > Property[key.name='data']:not([value.value=0]):not([value.value=false])",
    message: PROJECT_DATA_MESSAGE,
  },
  {
    selector:
      "Property[key.name='projection'] > ObjectExpression > Property[key.name='data']:not([value.value=0]):not([value.value=false])",
    message: PROJECT_DATA_MESSAGE,
  },
];

const IMMUTABLE_CACHE_FILE =
  "src/pages/api/projects/[[]id]/public/[[]pageId].ts";

const BCRYPT_RESTRICTION = {
  name: "bcrypt",
  message:
    "bcrypt no se usa: pixel-kit entra solo con Google o GitHub. Arreglo: usa el flujo de src/db/oauth.ts. Ver: planning/account-linking/spec.md.",
};

const TOOLTIP_PROVIDER_RESTRICTION = {
  name: "@/components/ui/tooltip",
  importNames: ["TooltipProvider"],
  message:
    'TooltipProvider ya envuelve toda la app en src/pages/_app.tsx. Arreglo: usa Tooltip, TooltipTrigger y TooltipContent sin provider propio; si falta en una pantalla, el error "Tooltip must be used within TooltipProvider" vuelve.',
};

const APP_ROOT_FILE = "src/pages/_app.tsx";

const IDENTITY_OWNER_FILES = ["src/db/adapters/mongo/users.ts"];

export default defineConfig([
  ...guardrailsConfig,
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "graphify-out/**",
    ".claude/**",
    "node_modules/**",
  ]),
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    plugins: { "pixel-kit": pixelKitPlugin },
    rules: {
      "pixel-kit/no-comments": "error",
      "pixel-kit/require-disable-reason": "error",
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/only-throw-error": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        {
          allowDefaultCaseForExhaustiveSwitch: false,
          requireDefaultForNonUnion: true,
        },
      ],
      "@typescript-eslint/no-unused-vars": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-ignore": true,
          "ts-nocheck": true,
          "ts-check": false,
          "ts-expect-error": "allow-with-description",
          minimumDescriptionLength: 10,
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "pixel-kit/no-mutating-array-methods": "error",
    },
  },
  {
    files: SOURCE_FILES,
    rules: {
      "prefer-const": "error",
      "no-var": "error",
      eqeqeq: "error",
      "no-eval": "error",
      "no-new-func": "error",
      "no-nested-ternary": "error",
      "no-restricted-syntax": ["error", ...RESTRICTED_SYNTAX],
      "no-console": "error",
      "import/no-cycle": "error",
      "react/no-array-index-key": "error",
      "react/no-unstable-nested-components": "error",
      "react/display-name": "error",
      "react/no-unescaped-entities": "error",
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/no-deriving-state-in-effects": "error",
      "react-hooks/rule-suppression": "error",
      "@next/next/no-img-element": "error",
      "jsx-a11y/alt-text": "error",
      "pixel-kit/import-boundaries": ["error", IMPORT_BOUNDARIES],
      "pixel-kit/no-manual-memoization": "error",
      "pixel-kit/effects-in-hooks": "error",
      "pixel-kit/hook-body-order": "error",
      "pixel-kit/restrict-timers": "error",
      "pixel-kit/query-key-constant": "error",
      "pixel-kit/query-through-owner": "error",
      "pixel-kit/cache-policy-constant": "error",
      "pixel-kit/no-default-export": "error",
      "pixel-kit/lazy-icon-sets": "error",
      "pixel-kit/fonts-through-catalog": "error",
      "react/no-danger": "error",
      "pixel-kit/app-routes-through-builders": "error",
      "pixel-kit/store-through-factory": "error",
      "pixel-kit/feature-public-api": "error",
      "pixel-kit/feature-folders": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...RESTRICTED_SYNTAX,
        ...PROJECT_DATA_SYNTAX,
      ],
    },
  },
  {
    files: ROUTE_BUILDER_FILES,
    rules: { "pixel-kit/app-routes-through-builders": "off" },
  },
  {
    files: TRANSLATED_FILES,
    rules: {
      "pixel-kit/no-literal-ui-text": ["error", { allow: UNTRANSLATED_TEXT }],
    },
  },
  {
    files: ROLE_CHECK_FILES,
    ignores: ROLE_SCHEMA_FILES,
    rules: { "pixel-kit/role-checks-through-permissions": "error" },
  },
  {
    files: SERVER_FILES,
    rules: { "no-console": ["error", { allow: ["error"] }] },
  },
  {
    files: [
      "src/instrumentation.ts",
      "src/instrumentation.node.ts",
      "src/db/oauthLog.ts",
    ],
    rules: { "no-console": ["error", { allow: ["info"] }] },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/config/services.ts",
      "src/db/adapters/*/config.ts",
      "src/storage/providers/*.config.ts",
      "src/analytics/adapters/*.config.ts",
    ],
    rules: { "pixel-kit/env-only-in-config": "error" },
  },
  {
    files: HOOK_FILES,
    rules: { "pixel-kit/effects-in-hooks": "off" },
  },
  {
    files: TIMER_FILES,
    rules: { "pixel-kit/restrict-timers": "off" },
  },
  {
    files: ROUTE_FILES,
    rules: { "pixel-kit/no-default-export": "off" },
  },
  {
    files: ["src/editor/**/*.{ts,tsx}"],
    ignores: [
      "src/editor/hooks/**",
      "src/editor/canvas/activeRenderer.ts",
      "src/**/*.test.ts",
    ],
    rules: { "pixel-kit/gate-account-actions": "error" },
  },
  {
    files: ["src/hooks/useStore.ts", "src/editor/bridge/**/*.{ts,tsx}"],
    rules: { "pixel-kit/store-through-factory": "off" },
  },
  {
    files: [
      "src/pages/index.tsx",
      "src/features/marketing/**/*.{ts,tsx}",
      "src/components/ui/button.tsx",
    ],
    rules: { "pixel-kit/no-decorative-gradients": "error" },
  },
  {
    files: ["src/editor/renderer/**/*.hot.ts"],
    rules: { "pixel-kit/no-alloc-in-hot": "error" },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/editor/core/components/address.ts",
      "src/editor/core/scene.ts",
    ],
    rules: { "pixel-kit/no-raw-instance-id": "error" },
  },
  {
    files: ["src/editor/core/**/*.ts", "src/editor/bridge/**/*.{ts,tsx}"],
    rules: { "pixel-kit/no-module-cache": "error" },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/editor/guest/stores/guest-projects.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "indexedDB",
          message:
            "indexedDB fuera del store invitado. Dos dueños del mismo esquema rompen la migración de versión. Arreglo: usa guestProjectsStore de @/editor/guest/stores/guest-projects. Ver: planning/guest-polish/spec.md.",
        },
      ],
    },
  },
  {
    files: ["src/editor/core/**/*.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        ...[
          "window",
          "document",
          "navigator",
          "localStorage",
          "sessionStorage",
          "HTMLElement",
          "OffscreenCanvas",
          "requestAnimationFrame",
          "indexedDB",
        ].map((name) => ({
          name,
          message:
            "The editor core is pure TypeScript and runs without a DOM: no browser globals. Receive what you need as an argument from `src/editor/bridge` or the renderer (`.claude/project.md`, Settled decisions).",
        })),
      ],
    },
  },
  {
    files: SOURCE_FILES,
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [BCRYPT_RESTRICTION, TOOLTIP_PROVIDER_RESTRICTION] },
      ],
      "pixel-kit/oauth-accounts-single-writer": [
        "error",
        { identityOwners: IDENTITY_OWNER_FILES },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [IMMUTABLE_CACHE_FILE],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            IMMUTABLE_CACHE_RESTRICTION,
            BCRYPT_RESTRICTION,
            TOOLTIP_PROVIDER_RESTRICTION,
          ],
        },
      ],
    },
  },
  {
    files: ["src/editor/**/*.{ts,tsx}"],
    ignores: [IMMUTABLE_CACHE_FILE, ORGANIZATION_LIST_EDITOR_FILES],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            IMMUTABLE_CACHE_RESTRICTION,
            ORGANIZATION_LIST_RESTRICTION,
            BCRYPT_RESTRICTION,
            TOOLTIP_PROVIDER_RESTRICTION,
          ],
        },
      ],
    },
  },
  {
    files: ["src/editor/{canvas,input,public}/**/*.{ts,tsx}"],
    ignores: [IMMUTABLE_CACHE_FILE],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            IMMUTABLE_CACHE_RESTRICTION,
            PUBLIC_VIEW_ORGANIZATION_RESTRICTION,
            BCRYPT_RESTRICTION,
            TOOLTIP_PROVIDER_RESTRICTION,
          ],
        },
      ],
    },
  },
  {
    files: [APP_ROOT_FILE],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [IMMUTABLE_CACHE_RESTRICTION, BCRYPT_RESTRICTION] },
      ],
    },
  },
]);
