---
paths:
  - "**/*.{ts,tsx}"
---

# Naming

Full guide with examples: `.claude/docs/naming.md`. It applies to code you write and to things you are asked to rename; don't sweep existing exported names.

A name says what something means or does in the domain, never what kind of thing it is. If a name needs a comment to be understood, rename it.

| Category | Pattern | Examples | Banned |
|---|---|---|---|
| Strings | content noun; add a format suffix only when the format matters | `projectName`, `shapeId`, `todayYMD`, `expiresAtIso` | `xxxString`, `xxxStr`, `str` |
| Numbers | quantity noun, plus the unit | `totalPages`, `days`, `rowsPerPage`, `durationMs` | `xxxNumber`, `num`, `n`, `xxxLength` |
| Booleans | `is`, `has`, `can`, `should`; positive form | `isSelected`, `hasChildren`, `canEdit`, `isDeleteDialogOpen` | negatives, `xxxFlag`, `showXxx` for state, bare adjectives like `editing` |
| Dates | a `Date` is a plain noun; a date string carries its format | `now`, `selectedMonthYM`, `todayYMD` | `date` when there are several |
| Arrays | plural noun; a derived array says how it differs | `shapes`, `visibleShapes`, `selectedShapeIds` | `xxxList`, `xxxArray`, `xxxItems` |
| Callback element | singular of the collection; `row` only for table rows | `pages.find((page) => …)`, `rows.map((row) => …)` | `item`, `el`, `x`, `d`, `r`, `i` for non-indexes |
| Lookups | `X_BY_Y` or `xByY` | `ICON_BY_TOOL`, `shapesById` | `xxxMap`, `xxxDict`, `mapping` |
| Several of one entity | qualify by role or moment | `activePage`, `selectedShape`, `updatedProject`, `previousShapes`, `targetParentId` | `shape1`, `shapeData`, `shapeObj`, `tmpShape` |
| Discriminated unions | value named after the concept, discriminant `kind`, camelCase members | `{ kind: "renamePage"; pageId }` | `type` or `mode` as discriminant, `xxxState` |
| Query hook results | destructure and rename by resource | `const { data: projects, isLoading: isLoadingProjects } = useProjects()` | `projectsQuery`, `detail`, keeping `data` |
| Mutations | the user's action; call `.mutate` on the object | `deleteProject.mutate(projectId)`, `deleteProject.isPending` | `xxxMutation`, `mutateXxx`, `const { mutate: deleteProject }` |
| `useState` | `[noun, setNoun]` or `[isX, setIsX]` | `[zoom, setZoom]`, `[isExportDialogOpen, setIsExportDialogOpen]` | `[state, setState]`, `xxxState`, `[open, setOpen]` when there are several |
| `useRef`, atoms | `xxxRef` and `xxxAtom` are allowed | `stageRef`, `selectedShapeIdsAtom` | |
| Pure helpers | verb plus object: find, filter, resolve, build, compute, parse, format, sort, `toX`, is/has, add/remove/toggle, report | `buildShapeTree`, `findShapeById`, `toExportFileName`, `isFrameShape` | `process`, `manage`, `transform`, `handle` outside events, `get` for computations, `xxxHelper`, `xxxUtil`, `Async` or `Fn` suffixes |
| Services | `<resource>Service` object; methods name the API action | `projectsService.getById`, `projectsService.update` | `get` for anything that isn't a request |
| Event handlers | `handle` plus the action; the prop is `on` plus the same action | `handleConfirmDelete` → `onConfirm` | `xxxHandler`, `handleClick` with no object |
| Types | the concept in PascalCase; allowed suffixes `Props`, `Response` (API shape), `Payload`, `Params`, `Options`, `FormValues`, `Row`, `Variables`, `Context`, `Config` | `ProjectResponse`, `UpdateProjectPayload`, `LoginFormValues` | `IXxx`, `TXxx`, `xxxType`, `xxxInterface`, `xxxModel`, `xxxDTO`, `xxxData`, `xxxItem`, `xxxState` for a plain shape |
| `as const` unions | plural UPPER_SNAKE source, derived type | `SHAPE_TOOLS` → `ShapeTool` | `xxxEnum`, `xxxValues` |
| Schemas | camelCase plus `Schema`; the inferred type is `XxxFormValues` | `loginFormSchema` → `LoginFormValues` | `xxxValidator`, `xxxRules` |
| Components | what it shows or lets the user do; UI words Card, Dialog, Sheet, Table, Header, Button, Row, Badge, Summary, List, Chart, Tab, Panel, Layout, Form, Picker, Select, Guard, Wizard, Legend, Toolbar | `LayersPanel`, `DeleteProjectDialog`, `ShapeToolbar`, `AuthGuard` | `xxxComponent`, `xxxWrapper`, `xxxContainer`, `xxxItem`, `CustomXxx`, `NewXxx`, `BaseXxx` |
| Screens and routes | the screen a route renders is `XxxView`; route files export `XxxPage` or `XxxLayout` | `EditorView`, `ProjectsPage` | `View` on anything that isn't a screen, `xxxScreen` |
| Hooks | `use` plus what it gives or lets you do | `useProjects`, `useSelectedShapes`, `useDeleteProject` | `useXxxQuery`, `useXxxData`, `useXxxLogic`, `useFetchXxx`, `useGetXxx` |
| Constants | UPPER_SNAKE_CASE concept | `PROJECTS_QUERY_KEY`, `MAX_ZOOM`, `AUTOSAVE_INTERVAL_MS` | `xxxConstants`, `CONST_` prefix |
| i18n keys | `<area>.<subarea>.<leaf>`, camelCase leaf named by its role; plurals per the i18n library | `projects.deleteError`, `editor.export.title` | keys named after the English text |

Files: follow the casing the folder already uses. For new folders, components `PascalCase.tsx`, hooks `useCamelCase.ts`, everything else `kebab-case.ts` with a role suffix when the folder mixes roles (`.service.ts`, `.types.ts`, `.constants.ts`). Framework files keep the framework's names.

When two names collide, rename by role, never by kind or number. Names are as short as their scope allows; don't abbreviate (`grp`, `btn`, `msg`).
